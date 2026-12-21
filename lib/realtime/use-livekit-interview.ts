"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Room, RoomEvent, Track, RemoteTrack, RemoteTrackPublication, RemoteParticipant } from "livekit-client";

export interface LivekitInterviewState {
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
  avatarTrack: Track | null;
  start: () => Promise<void>;
  stop: () => Promise<void>;
}

let entryCounter = 0;
function nextEntryId(): string { return `entry-${++entryCounter}`; }

type ErrorRule = [RegExp, string, string, boolean];
function classifyError(err: unknown) {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const haystack = raw.toLowerCase();
  const rules: ErrorRule[] = [
    [/notallowed|permission denied|permission_denied/, "permission_denied", "Microphone access is required.", true],
    [/notfound|devicesnotfound|no microphone/, "microphone_unavailable", "No microphone found.", false],
    [/notreadable|track (start|ended)|audio_capture_failed/, "audio_capture_failed", "Microphone stopped responding.", true],
    [/webrtc is not available|not support|unsupported/, "unsupported_browser", "Browser does not support required audio features.", false],
    [/expired/, "session_expired", "This interview session has expired. Start a new interview.", false],
    [/invalid_state/, "invalid_state", "This interview can no longer be joined. Start a new interview.", false],
    [/auth_failed|401|403|unauthor|api key/, "auth_failed", "Server not authenticated with LiveKit.", false],
    [/rate_limited|429|too many requests/, "rate_limited", "Rate limited. Try again shortly.", true],
    [/connection_failed|network|failed to fetch|\bice\b|websocket/, "connection_failed", "Lost connection to LiveKit.", true],
    [/token/, "token_failed", "Could not get LiveKit token.", true],
    [/no interviewer|interviewer not joined/, "no_interviewer", "Interviewer has not joined yet.", true],
  ];
  for (const [pattern, kind, message, retryable] of rules) {
    if (pattern.test(haystack)) return { kind, message, retryable };
  }
  return { kind: "unknown", message: "LiveKit session error. Please try again.", retryable: true };
}

interface LevelMeter { read(): number; dispose(): void; }

function stopMediaStream(stream: MediaStream | null) {
  if (!stream) return;
  stream.getTracks().forEach(t => { try { t.stop(); } catch {} });
}

function createMicMeter(context: AudioContext, stream: MediaStream, smoothing: number, micFrameIdRef: React.MutableRefObject<number>) {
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
    const next = rms <= 0.02 ? 0 : Math.min(1, (rms - 0.02) / (1 - 0.02));
    level = next > level ? next : level * 0.88 + next * 0.12;
    micFrameIdRef.current = requestAnimationFrame(tick);
  };
  micFrameIdRef.current = requestAnimationFrame(tick);
  return {
    read: () => level,
    dispose: () => { if (micFrameIdRef.current) cancelAnimationFrame(micFrameIdRef.current); try { source.disconnect(); } catch {} try { analyser.disconnect(); } catch {} },
  };
}

function createAssistantMeter(context: AudioContext, stream: MediaStream, smoothing: number, assistantFrameIdRef: React.MutableRefObject<number>) {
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
    const next = rms <= 0.02 ? 0 : Math.min(1, (rms - 0.02) / (1 - 0.02));
    level = next > level ? next : level * 0.88 + next * 0.12;
    assistantFrameIdRef.current = requestAnimationFrame(tick);
  };
  assistantFrameIdRef.current = requestAnimationFrame(tick);
  return {
    read: () => level,
    dispose: () => { if (assistantFrameIdRef.current) cancelAnimationFrame(assistantFrameIdRef.current); try { source.disconnect(); } catch {} try { analyser.disconnect(); } catch {} },
  };
}

function ensureAudioContext(meterContextRef: React.MutableRefObject<AudioContext | null>) {
  let context = meterContextRef.current;
  if (context && context.state !== "closed") {
    if (context.state === "suspended") void context.resume();
    return context;
  }
  const Ctor = window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  context = new Ctor();
  meterContextRef.current = context;
  if (context.state === "suspended") void context.resume();
  return context;
}

function releaseAudio(micMeterRef: React.MutableRefObject<{ current: LevelMeter | undefined }>, assistantMeterRef: React.MutableRefObject<{ current: LevelMeter | undefined }>, micStreamRef: React.MutableRefObject<MediaStream | null>, meterContextRef: React.MutableRefObject<AudioContext | null>) {
  micMeterRef.current?.current?.dispose(); micMeterRef.current.current = undefined;
  assistantMeterRef.current?.current?.dispose(); assistantMeterRef.current.current = undefined;
  stopMediaStream(micStreamRef.current); micStreamRef.current = null;
  const context = meterContextRef.current; meterContextRef.current = null; if (context && context.state !== "closed") void context.close().catch(() => {});
}

async function releaseRoom(roomRef: React.MutableRefObject<Room | null>, handleParticipantConnected: (participant: RemoteParticipant) => void, handleTrackSubscribed: (track: RemoteTrack, publication: RemoteTrackPublication, participant: RemoteParticipant) => void, handleActiveSpeakersChanged: (speakers: { identity: string; metadata?: string | null }[]) => void, handleDataReceived: (payload: Uint8Array, participant?: RemoteParticipant) => void, joinTimeoutRef: React.MutableRefObject<ReturnType<typeof setTimeout> | null>) {
  const room = roomRef.current; roomRef.current = null;
  if (room) {
    room.off(RoomEvent.ParticipantConnected, handleParticipantConnected);
    room.off(RoomEvent.TrackSubscribed, handleTrackSubscribed);
    room.off(RoomEvent.ActiveSpeakersChanged, handleActiveSpeakersChanged);
    room.off(RoomEvent.DataReceived, handleDataReceived);
    try { await room.disconnect(); } catch {}
  }
  if (joinTimeoutRef.current) { clearTimeout(joinTimeoutRef.current); joinTimeoutRef.current = null; }
}

export function useLivekitInterview(options: { sessionId: string; userId?: string }) {
  const { sessionId } = options;

  const [state, setState] = useState<LivekitInterviewState["state"]>("idle");
  const [error, setError] = useState<{ kind: string; message: string; retryable: boolean } | null>(null);
  const [transcript, setTranscript] = useState<LivekitInterviewState["transcript"]>([]);
  const [muted, setMuted] = useState(false);
  const [remainingMs] = useState<number | null>(null);
  const [idleWarning] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [interviewerJoined, setInterviewerJoined] = useState(false);
  const [avatarTrack, setAvatarTrack] = useState<Track | null>(null);

  const mutedRef = useRef(false);
  const roomRef = useRef<Room | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const meterContextRef = useRef<AudioContext | null>(null);
  const activeRef = useRef(false);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptRef = useRef(0);
  const streamingRef = useRef<{ assistant?: string; user?: string }>({});
  const micFrameIdRef = useRef(0);
  const assistantFrameIdRef = useRef(0);
  const joinTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const micMeterRef = useRef({ current: undefined as LevelMeter | undefined });
  const assistantMeterRef = useRef({ current: undefined as LevelMeter | undefined });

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
    roomRef.current?.localParticipant.setMicrophoneEnabled(!m);
  }, [applyMicGate]);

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

  const handleParticipantConnected = useCallback((participant: RemoteParticipant) => {
    if (participant.identity.startsWith("agent-") || participant.metadata) {
      setInterviewerJoined(true);
      if (joinTimeoutRef.current) { clearTimeout(joinTimeoutRef.current); joinTimeoutRef.current = null; }
    }
  }, []);

  const handleTrackSubscribed = useCallback((track: RemoteTrack, publication: RemoteTrackPublication, participant: RemoteParticipant) => {
    if (track.kind === Track.Kind.Video) {
      setAvatarTrack(track);
    }
    if (track.kind === Track.Kind.Audio) {
      track.attach();
      const context = ensureAudioContext(meterContextRef);
      if (context) assistantMeterRef.current.current = createAssistantMeter(context, new MediaStream([track.mediaStreamTrack]), 0.7, assistantFrameIdRef);
    }
  }, []);

  const handleActiveSpeakersChanged = useCallback((speakers: { identity: string; metadata?: string | null }[]) => {
    const hasUserSpeaking = speakers.some(s => s.identity === roomRef.current?.localParticipant.identity);
    const hasAgentSpeaking = speakers.some(s => s.identity.startsWith("agent-") || s.metadata);
    
    if (hasUserSpeaking && hasAgentSpeaking) {
      setState("interrupting");
    } else if (hasUserSpeaking) {
      setState("user_speaking");
    } else if (hasAgentSpeaking) {
      setState("assistant_speaking");
    } else {
      setState("listening");
    }
  }, []);

  const handleDataReceived = useCallback((payload: Uint8Array, participant?: RemoteParticipant) => {
    if (!participant || (!participant.identity.startsWith("agent-") && !participant.metadata)) return;
    try {
      const data = JSON.parse(new TextDecoder().decode(payload));
      if (data.type === "transcript" && data.text) {
        if (data.role === "assistant") {
          const id = (streamingRef.current.assistant ??= nextEntryId());
          setTranscript(p => p.some(e => e.id === id)
            ? p.map(e => e.id === id ? { ...e, text: e.text + data.text } : e)
            : [...p, { id, role: "assistant", text: data.text, status: "streaming", startedAt: Date.now() }]);
        } else if (data.role === "user") {
          if (!data.text) {
            const id = nextEntryId();
            streamingRef.current.user = id;
            setTranscript(p => [...p, { id, role: "user", text: "", status: "streaming", startedAt: Date.now() }]);
          } else {
            const id = (streamingRef.current.user ??= nextEntryId());
            setTranscript(p => p.some(e => e.id === id)
              ? p.map(e => e.id === id ? { ...e, text: e.text + data.text } : e)
              : [...p, { id, role: "user", text: data.text, status: "streaming", startedAt: Date.now() }]);
          }
        }
      } else if (data.type === "transcript_done" && data.role === "assistant") {
        finalizeAssistant(data.interrupted ?? false);
      } else if (data.type === "user_speech_ended") {
        finalizeUser();
      }
    } catch {}
  }, [finalizeAssistant, finalizeUser]);

  const cancelReconnect = useCallback(() => { if (reconnectTimerRef.current) { clearTimeout(reconnectTimerRef.current); reconnectTimerRef.current = null; } }, []);

  const connect = useCallback(async () => {
    setState("connecting"); setError(null);
    let micStream: MediaStream | null = null;
    try { micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false }); }
    catch (err) { setError(classifyError(err)); setState("error"); return; }
    micStreamRef.current = micStream; applyMicGate();

    try {
      const res = await fetch(`/api/realtime/interview/livekit-token`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId }) });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error ? `${data.error}: ${data.message ?? ""}` : `Status ${res.status}`);
      }
      const payload = await res.json();
      const url = payload.url;
      const token = payload.token;
      nextSeqRef.current = typeof payload.nextSeq === "number" ? payload.nextSeq : 1;

      const room = new Room({ adaptiveStream: true, dynacast: true });
      roomRef.current = room;

      room.on(RoomEvent.ParticipantConnected, handleParticipantConnected);
      room.on(RoomEvent.TrackSubscribed, handleTrackSubscribed);
      room.on(RoomEvent.ActiveSpeakersChanged, handleActiveSpeakersChanged);
      room.on(RoomEvent.DataReceived, handleDataReceived);

      await room.connect(url, token);
      if (!activeRef.current) { await room.disconnect(); return; }

      const micTrack = micStream.getAudioTracks()[0];
      if (micTrack) await room.localParticipant.publishTrack(micTrack);

      await room.localParticipant.setMicrophoneEnabled(true);
      const context = ensureAudioContext(meterContextRef);
      if (context) micMeterRef.current.current = createMicMeter(context, micStream, 0.6, micFrameIdRef);

      joinTimeoutRef.current = setTimeout(() => {
        if (!interviewerJoined && activeRef.current) {
          setError({ kind: "no_interviewer", message: "Interviewer has not joined. Continue without avatar?", retryable: true });
          setState("error");
        }
      }, 20000);

      setState("listening");
    } catch (err) {
      releaseAudio(micMeterRef, assistantMeterRef, micStreamRef, meterContextRef);
      await releaseRoom(roomRef, handleParticipantConnected, handleTrackSubscribed, handleActiveSpeakersChanged, handleDataReceived, joinTimeoutRef);
      if (activeRef.current) { setError(classifyError(err)); setState("error"); return; }
      setError(classifyError(err)); setState("error");
    }
  }, [sessionId, handleParticipantConnected, handleTrackSubscribed, handleActiveSpeakersChanged, handleDataReceived, applyMicGate, interviewerJoined]);

  const scheduleReconnect = useCallback(() => {
    if (!activeRef.current) return;
    if (reconnectAttemptRef.current >= 3) { setError({ kind: "connection_failed", message: "Could not reconnect.", retryable: true }); setState("error"); return; }
    reconnectAttemptRef.current++; setState("reconnecting");
    reconnectTimerRef.current = setTimeout(async () => { reconnectTimerRef.current = null; if (!activeRef.current) return; await releaseRoom(roomRef, handleParticipantConnected, handleTrackSubscribed, handleActiveSpeakersChanged, handleDataReceived, joinTimeoutRef); releaseAudio(micMeterRef, assistantMeterRef, micStreamRef, meterContextRef); await connect(); }, 800 * 2 ** (reconnectAttemptRef.current - 1));
  }, [connect, handleParticipantConnected, handleTrackSubscribed, handleActiveSpeakersChanged, handleDataReceived]);

  const start = useCallback(async () => {
    if (activeRef.current) return;
    cancelReconnect(); activeRef.current = true; setIsActive(true);
    setTranscript([]); streamingRef.current = {}; reconnectAttemptRef.current = 0; setState("connecting");
    setAvatarTrack(null);
    await connect();
  }, [cancelReconnect, connect]);

  const stop = useCallback(async () => {
    activeRef.current = false; setIsActive(false);
    cancelReconnect(); await releaseRoom(roomRef, handleParticipantConnected, handleTrackSubscribed, handleActiveSpeakersChanged, handleDataReceived, joinTimeoutRef); releaseAudio(micMeterRef, assistantMeterRef, micStreamRef, meterContextRef);
    // Finish every pending turn save before submitting the interview.
    await Promise.all(pendingSavesRef.current);
    const finalTurns = transcript.filter((t) => t.status === "final" && t.text?.trim()).map((t, i) => ({ seq: (nextSeqRef.current ?? 1) + i, role: t.role, text: t.text.trim(), interrupted: t.interrupted ?? false }));
    if (finalTurns.length > 0) {
      await saveTurns(finalTurns);
    }
    let retries = 3;
    while (retries > 0) {
      try { await fetch(`/api/realtime/interview/complete`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId }) }); break; } catch { retries--; await new Promise(r => setTimeout(r, 500)); }
    }
    window.location.href = `/mock-interviews/${sessionId}/results`;
    setTranscript([]); streamingRef.current = {}; setError(null); setState("idle"); setAvatarTrack(null);
  }, [sessionId, transcript, cancelReconnect, handleParticipantConnected, handleTrackSubscribed, handleActiveSpeakersChanged, handleDataReceived, saveTurns]);

  useEffect(() => () => { activeRef.current = false; cancelReconnect(); const room = roomRef.current; roomRef.current = null; if (room) void room.disconnect().catch(() => {}); micMeterRef.current?.current?.dispose(); assistantMeterRef.current?.current?.dispose(); stopMediaStream(micStreamRef.current); micStreamRef.current = null; const context = meterContextRef.current; meterContextRef.current = null; if (context && context.state !== "closed" && context.close) void context.close().catch(() => {}); if (joinTimeoutRef.current) { clearTimeout(joinTimeoutRef.current); joinTimeoutRef.current = null; } }, [cancelReconnect]);

  const getMicLevel = useCallback(() => { const meter = micMeterRef.current?.current ?? null; if (!meter) return 0; return meter.read(); }, []);
  const getAssistantLevel = useCallback(() => { const meter = assistantMeterRef.current?.current ?? null; if (!meter) return 0; return meter.read(); }, []);

  return { state, turnOwner: state === "user_speaking" ? "user" : state === "assistant_speaking" ? "assistant" : "none", isActive, error, transcript, micLevel: getMicLevel, assistantLevel: getAssistantLevel, muted, setMuted: setMutedCB, remainingMs: null, idleWarning: false, avatarTrack, start, stop };
}
