"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { openaiRealtime, runVoiceAgent, stopMediaStream, type VoiceAgentEvent, type VoiceSession } from "samai-sdk/voice";
import { REALTIME_MODELS, DEFAULT_REALTIME_MODEL, REALTIME_SESSION_CONFIG } from "@/lib/realtime/config";
import { createVoiceAgent } from "@/lib/realtime/agent";

const RECONNECT_BASE_DELAY_MS = 800;
const MICROPHONE_NOISE_FLOOR = 0.02;

let entryCounter = 0;
function nextEntryId(): string { return `entry-${++entryCounter}`; }

export interface RealtimeInterviewState {
  state: "idle" | "connecting" | "listening" | "user_speaking" | "assistant_speaking" | "thinking" | "reconnecting" | "error" | "interrupting";
  turnOwner: "user" | "assistant" | "none";
  isActive: boolean;
  error: { kind: string; message: string; retryable: boolean } | null;
  transcript: Array<{ id: string; role: "user" | "assistant"; text: string; status: "streaming" | "final" | "interrupted"; interrupted?: boolean; startedAt: number }>;
  micLevel: () => number;
  assistantLevel: () => number;
  muted: boolean;
  setMuted: (m: boolean) => void;
  remainingMs: number | null;
  idleWarning: boolean;
  start: () => Promise<void>;
  stop: () => Promise<void>;
}

function classifyError(err: unknown) {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const haystack = raw.toLowerCase();
  const rules: Array<[RegExp, string, string, boolean]> = [
    [/notallowed|permission denied|permission_denied/, "permission_denied", "Microphone access is required.", true],
    [/notfound|devicesnotfound|no microphone/, "microphone_unavailable", "No microphone found.", false],
    [/notreadable|track (start|ended)|audio_capture_failed/, "audio_capture_failed", "Microphone stopped responding.", true],
    [/webrtc is not available|not support|unsupported/, "unsupported_browser", "Browser does not support required audio features.", false],
    [/auth_failed|401|403|unauthor|api key/, "auth_failed", "Server not authenticated with OpenAI.", false],
    [/rate_limited|429|too many requests/, "rate_limited", "OpenAI rate limiting. Try again shortly.", true],
    [/model_unavailable|\bmodel\b/, "model_unavailable", "Realtime model not available.", false],
    [/connection_failed|network|failed to fetch|\bice\b|websocket/, "connection_failed", "Lost connection to voice service.", true],
    [/expired/, "session_expired", "This interview session has expired. Start a new interview.", false],
    [/invalid_state/, "invalid_state", "This interview can no longer be joined. Start a new interview.", false],
    [/session/, "session_failed", "Could not start realtime session.", true],
  ];
  for (const [pattern, kind, message, retryable] of rules) {
    if (pattern.test(haystack)) return { kind, message, retryable };
  }
  return { kind: "unknown", message: "Voice session error. Please try again.", retryable: true };
}

interface LevelMeter { read(): number; dispose(): void; }

export function useRealtimeInterview(options: { sessionId: string; userId: string }): RealtimeInterviewState {
  const { sessionId } = options;

  const [state, setState] = useState<RealtimeInterviewState["state"]>("idle");
  const [error, setError] = useState<RealtimeInterviewState["error"]>(null);
  const [transcript, setTranscript] = useState<RealtimeInterviewState["transcript"]>([]);
  const [muted, setMuted] = useState(false);
  const [remainingMs] = useState<number | null>(null);
  const [idleWarning] = useState(false);
  const [isActive, setIsActive] = useState(false);

  const mutedRef = useRef(false);
  const assistantSpeakingRef = useRef(false);
  const sessionRef = useRef<VoiceSession | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const meterContextRef = useRef<AudioContext | null>(null);
  const activeRef = useRef(false);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptRef = useRef(0);
  const reconnectRef = useRef<() => void>(() => {});
  const streamingRef = useRef<{ user?: string; assistant?: string }>({});
  const micFrameIdRef = useRef<number>(0);
  const assistantFrameIdRef = useRef<number>(0);

  const micMeterRef = useRef<{ current: LevelMeter | null | undefined }>({ current: undefined });
  const assistantMeterRef = useRef<{ current: LevelMeter | null | undefined }>({ current: undefined });

  const nextSeqRef = useRef<number | null>(null);
  const turnBufferRef = useRef<Array<{ seq: number; role: string; text: string; interrupted?: boolean }>>([]);
  const pendingSavesRef = useRef<Array<Promise<void>>>([]);

  const applyMicGate = useCallback(() => {
    const track = micStreamRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !mutedRef.current;
  }, []);

  const setMutedCB = useCallback((m: boolean) => {
    mutedRef.current = m;
    setMuted(m);
    applyMicGate();
  }, [applyMicGate]);

  const ensureAudioContext = useCallback((): AudioContext | null => {
    let context = meterContextRef.current;
    if (context && context.state !== "closed") {
      if (context.state === "suspended") void context.resume();
      return context;
    }
    const Ctor = window.AudioContext ?? (window as any).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
    meterContextRef.current = context;
    if (context.state === "suspended") void context.resume();
    return context;
  }, []);

  const createMicMeter = useCallback((context: AudioContext, stream: MediaStream, smoothing: number): LevelMeter => {
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = smoothing;
    const source = context.createMediaStreamSource(stream);
    source.connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    let level = 0;
    const tick = () => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const centred = ((data[i] ?? 128) - 128) / 128;
        sum += centred * centred;
      }
      const rms = Math.sqrt(sum / data.length);
      const next = rms <= MICROPHONE_NOISE_FLOOR ? 0 : Math.min(1, (rms - MICROPHONE_NOISE_FLOOR) / (1 - MICROPHONE_NOISE_FLOOR));
      level = next > level ? next : level * 0.88 + next * 0.12;
      micFrameIdRef.current = requestAnimationFrame(tick);
    };
    micFrameIdRef.current = requestAnimationFrame(tick);
    return {
      read: () => level,
      dispose: () => { if (micFrameIdRef.current) cancelAnimationFrame(micFrameIdRef.current); try { source.disconnect(); } catch {} try { analyser.disconnect(); } catch {} },
    };
  }, []);

  const createAssistantMeter = useCallback((context: AudioContext, stream: MediaStream, smoothing: number): LevelMeter => {
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = smoothing;
    const source = context.createMediaStreamSource(stream);
    source.connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    let level = 0;
    const tick = () => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const centred = ((data[i] ?? 128) - 128) / 128;
        sum += centred * centred;
      }
      const rms = Math.sqrt(sum / data.length);
      const next = rms <= MICROPHONE_NOISE_FLOOR ? 0 : Math.min(1, (rms - MICROPHONE_NOISE_FLOOR) / (1 - MICROPHONE_NOISE_FLOOR));
      level = next > level ? next : level * 0.88 + next * 0.12;
      assistantFrameIdRef.current = requestAnimationFrame(tick);
    };
    assistantFrameIdRef.current = requestAnimationFrame(tick);
    return {
      read: () => level,
      dispose: () => { if (assistantFrameIdRef.current) cancelAnimationFrame(assistantFrameIdRef.current); try { source.disconnect(); } catch {} try { analyser.disconnect(); } catch {} },
    };
  }, []);

  /** Save one final turn as soon as it arrives, in batches of at most 50. */
  const saveTurns = useCallback(async (turns: Array<{ seq: number; role: string; text: string; interrupted?: boolean }>) => {
    if (turns.length === 0) return;
    for (let i = 0; i < turns.length; i += 50) {
      const chunk = turns.slice(i, i + 50);
      try {
        const res = await fetch(`/api/realtime/interview/turns`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId, turns: chunk }),
        });
        if (!res.ok) throw new Error(`turns save failed with status ${res.status}`);
      } catch (err) {
        setError({ kind: "save_failed", message: "A turn could not be saved and may be lost.", retryable: true });
        console.error("Failed to save turns:", err);
      }
    }
  }, [sessionId]);

  const recordFinalTurn = useCallback((role: string, text: string, interrupted?: boolean) => {
    const seq = nextSeqRef.current != null ? nextSeqRef.current++ : turnBufferRef.current.length + 1;
    turnBufferRef.current.push({ seq, role, text, interrupted: interrupted ?? false });
    const batch = turnBufferRef.current.splice(0, turnBufferRef.current.length);
    const p = saveTurns(batch);
    pendingSavesRef.current.push(p);
    const settle = () => { pendingSavesRef.current = pendingSavesRef.current.filter((x) => x !== p); };
    p.then(settle, settle);
  }, [saveTurns]);

  const finalizeAssistant = useCallback((interrupted: boolean) => {
    const id = streamingRef.current.assistant;
    streamingRef.current.assistant = undefined;
    if (!id) return;
    let finalText = "";
    setTranscript(p => {
      const found = p.find(e => e.id === id);
      finalText = found ? found.text.trimEnd() : "";
      return p.map(e => e.id === id ? { ...e, status: interrupted ? "interrupted" : "final", interrupted: interrupted || undefined, text: finalText } : e);
    });
    if (finalText) recordFinalTurn("assistant", finalText, interrupted);
  }, [recordFinalTurn]);

  const finalizeUser = useCallback(() => {
    const id = streamingRef.current.user;
    streamingRef.current.user = undefined;
    if (!id) return;
    let finalText = "";
    setTranscript(p => {
      const found = p.find(e => e.id === id);
      finalText = found ? found.text.trim() : "";
      return p.map(e => e.id === id ? { ...e, status: "final", text: finalText, interrupted: e.interrupted } : e);
    });
    if (finalText) recordFinalTurn("user", finalText, false);
  }, [recordFinalTurn]);

  const handleEvent = useCallback((event: VoiceAgentEvent) => {
    switch (event.type) {
      case "connection-state": {
        switch (event.state) {
          case "connected":
            reconnectAttemptRef.current = 0;
            setError(null);
            setState("listening");
            break;
          case "connecting": setState("connecting"); break;
          case "reconnecting": setState("reconnecting"); break;
          case "failed":
            if (activeRef.current) reconnectRef.current();
            else { setError({ kind: "connection_failed", message: "Lost connection.", retryable: true }); setState("error"); }
            break;
          case "closed": if (!activeRef.current) setState("idle"); break;
        }
        break;
      }
      case "user-speech-started":
        if (assistantSpeakingRef.current) {
          assistantSpeakingRef.current = false;
          finalizeAssistant(true);
        }
        setState("user_speaking");
        break;
      case "user-transcript-delta": {
        if (!event.delta) {
          const id = nextEntryId();
          streamingRef.current.user = id;
          setTranscript(p => [...p, { id, role: "user", text: "", status: "streaming", startedAt: Date.now() }]);
        } else {
          const id = (streamingRef.current.user ??= nextEntryId());
          setTranscript(p => p.some(e => e.id === id)
            ? p.map(e => e.id === id ? { ...e, text: e.text + event.delta } : e)
            : [...p, { id, role: "user", text: event.delta, status: "streaming", startedAt: Date.now() }]);
        }
        break;
      }
      case "user-speech-ended": finalizeUser(); setState("thinking"); break;
      case "assistant-transcript-delta": {
        const id = (streamingRef.current.assistant ??= nextEntryId());
        setTranscript(p => p.some(e => e.id === id)
          ? p.map(e => e.id === id ? { ...e, text: e.text + event.delta } : e)
          : [...p, { id, role: "assistant", text: event.delta, status: "streaming", startedAt: Date.now() }]);
        break;
      }
      case "assistant-transcript-done": finalizeAssistant(false); break;
      case "response-cancelled": assistantSpeakingRef.current = false; finalizeAssistant(true); break;
      case "agent-speech-started": assistantSpeakingRef.current = true; setState("assistant_speaking"); break;
      case "agent-speech-ended": assistantSpeakingRef.current = false; setState(p => (p === "assistant_speaking" ? "listening" : p)); break;
      case "interruption": setState("interrupting"); break;
    }
  }, [finalizeAssistant, finalizeUser]);

  const releaseAudio = useCallback(() => {
    micMeterRef.current?.current?.dispose(); micMeterRef.current.current = undefined;
    assistantMeterRef.current?.current?.dispose(); assistantMeterRef.current.current = undefined;
    const el = audioElRef.current; if (el) { el.pause(); el.srcObject = null; } audioElRef.current = null;
    stopMediaStream(micStreamRef.current); micStreamRef.current = null;
    const context = meterContextRef.current; meterContextRef.current = null; if (context && context.state !== "closed") void context.close().catch(() => {});
  }, []);

  const releaseSession = useCallback(async () => {
    const s = sessionRef.current; sessionRef.current = null;
    if (s) { try { await s.close(); } catch {} }
  }, []);

  const cancelReconnect = useCallback(() => { if (reconnectTimerRef.current) { clearTimeout(reconnectTimerRef.current); reconnectTimerRef.current = null; } }, []);

  const connect = useCallback(async () => {
    setState("connecting"); setError(null);
    let micStream: MediaStream;
    try { micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false }); }
    catch (err) { setError(classifyError(err)); setState("error"); return; }
    micStreamRef.current = micStream; applyMicGate();

    let sessionInfo: any;
    try {
      const res = await fetch(`/api/realtime/interview/session`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId }) });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error ? `${data.error}: ${data.message ?? ""}` : `Status ${res.status}`);
      }
      sessionInfo = await res.json();
      nextSeqRef.current = typeof sessionInfo.nextSeq === "number" ? sessionInfo.nextSeq : 1;
    } catch (err) { releaseAudio(); setError(classifyError(err)); setState("error"); return; }

    const model = REALTIME_MODELS.includes(sessionInfo.model) ? sessionInfo.model : DEFAULT_REALTIME_MODEL;
    const agent = createVoiceAgent(model, sessionInfo.voice, sessionInfo.instructions);
    const context = ensureAudioContext();

    if (!audioElRef.current) { const el = new Audio(); el.setAttribute("playsinline", "true"); audioElRef.current = el; }
    const audioEl = audioElRef.current;

    try {
      const provider = openaiRealtime({
        transport: "webrtc",
        clientSecret: sessionInfo.clientSecret,
        model,
        voice: sessionInfo.voice,
        inputStream: micStream,
        turnDetection: REALTIME_SESSION_CONFIG.audio.input.turn_detection,
        onRemoteStream: (rs) => { audioEl.srcObject = rs; audioEl.autoplay = true; void audioEl.play().catch(() => {}); if (context) (assistantMeterRef as any).current!.current = createAssistantMeter(context, rs, 0.7); },
      });
      const { session } = await runVoiceAgent(provider, agent, { onEvent: handleEvent });
      if (!activeRef.current) { await session.close(); return; }
      sessionRef.current = session;
      if (context) (micMeterRef as any).current!.current = createMicMeter(context, micStream, 0.6);
    } catch (err) {
      releaseAudio(); await releaseSession();
      if (activeRef.current) { setError(classifyError(err)); reconnectRef.current(); return; }
      setError(classifyError(err)); setState("error");
    }
  }, [sessionId, handleEvent, finalizeAssistant, finalizeUser, applyMicGate, ensureAudioContext, createMicMeter, createAssistantMeter, releaseAudio, releaseSession]);

  const scheduleReconnect = useCallback(() => {
    if (!activeRef.current) return;
    if (reconnectAttemptRef.current >= 3) { setError({ kind: "connection_failed", message: "Could not reconnect.", retryable: true }); setState("error"); return; }
    reconnectAttemptRef.current++; setState("reconnecting");
    reconnectTimerRef.current = setTimeout(async () => { reconnectTimerRef.current = null; if (!activeRef.current) return; await releaseSession(); releaseAudio(); await connect(); }, RECONNECT_BASE_DELAY_MS * 2 ** (reconnectAttemptRef.current - 1));
  }, [connect]);

  reconnectRef.current = scheduleReconnect;

  const start = useCallback(async () => {
    if (activeRef.current) return;
    cancelReconnect(); activeRef.current = true; setIsActive(true);
    setTranscript([]); streamingRef.current = {}; reconnectAttemptRef.current = 0; setState("connecting");
    await connect();
  }, [cancelReconnect, connect]);

  const stop = useCallback(async () => {
    activeRef.current = false; assistantSpeakingRef.current = false; setIsActive(false);
    cancelReconnect(); await releaseSession(); releaseAudio();
    // Finish every pending turn save before submitting the interview.
    await Promise.all(pendingSavesRef.current);
    const finalTurns = transcript.filter(t => t.status === "final" && t.text.trim()).map((t, i) => ({ seq: (nextSeqRef.current ?? 1) + i, role: t.role, text: t.text.trim(), interrupted: t.interrupted }));
    if (finalTurns.length > 0) {
      await saveTurns(finalTurns);
    }
    try { await fetch(`/api/realtime/interview/complete`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId }) }); } catch {}
    window.location.href = `/mock-interviews/${sessionId}/results`;
    setTranscript([]); streamingRef.current = {}; setError(null); setState("idle");
  }, [sessionId, transcript, cancelReconnect, releaseAudio, releaseSession, saveTurns]);

  useEffect(() => () => { activeRef.current = false; cancelReconnect(); const s = sessionRef.current; sessionRef.current = null; if (s) void s.close().catch(() => {}); micMeterRef.current?.current?.dispose(); assistantMeterRef.current?.current?.dispose(); stopMediaStream(micStreamRef.current); micStreamRef.current = null; const el = audioElRef.current; if (el) { el.pause(); el.srcObject = null; } audioElRef.current = null; const context = meterContextRef.current; if (context && context.state !== "closed") void context.close().catch(() => {}); }, [cancelReconnect]);

  const getMicLevel = useCallback(() => {
    const meter = micMeterRef.current.current;
    if (!meter) return 0;
    return meter.read();
  }, []);
  const getAssistantLevel = useCallback(() => {
    const meter = assistantMeterRef.current.current;
    if (!meter) return 0;
    return meter.read();
  }, []);

  return { state, turnOwner: state === "user_speaking" ? "user" : state === "assistant_speaking" ? "assistant" : "none", isActive, error, transcript, micLevel: getMicLevel, assistantLevel: getAssistantLevel, muted, setMuted: setMutedCB, remainingMs: null, idleWarning: false, start, stop };
}