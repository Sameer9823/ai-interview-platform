"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Waveform } from "./device-check";
import { toWav } from "@/lib/english/wav";

export interface RunnerQuestion {
  id: string;
  section: string;
  shown: string | null; // read-aloud text; every other prompt is audio only
  prepSeconds: number;
  responseSeconds: number;
}

const SPEECH_LEVEL = 0.02;

function beep() {
  const ctx = new AudioContext();
  const osc = ctx.createOscillator();
  osc.frequency.value = 880;
  osc.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.25);
  osc.onended = () => void ctx.close();
  return new Promise<void>((r) => setTimeout(r, 300));
}

function Ring({ fraction, seconds }: { fraction: number; seconds: number }) {
  const c = 2 * Math.PI * 58;
  return (
    <svg className="ea-ring" viewBox="0 0 140 140" role="img" aria-label={`${seconds} seconds left`}>
      <circle className="track" cx="70" cy="70" r="58" />
      <circle className="bar" cx="70" cy="70" r="58" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, Math.max(0, fraction)))} transform="rotate(-90 70 70)" />
      <text x="70" y="82" textAnchor="middle">{seconds}</text>
    </svg>
  );
}

type Phase = "idle" | "loading" | "playing" | "prep" | "recording" | "saving" | "failed";

/**
 * Hands-free flow: the prompt plays once, a beep opens the answer window, and the answer ends
 * when the person presses Next, stops speaking for a few seconds, or the time runs out. Then the next question starts by itself.
 */
export function Runner({ attemptId, question, number, total }: { attemptId: string; question: RunnerQuestion; number: number; total: number }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>(number === 1 ? "idle" : "loading");
  const [left, setLeft] = useState(0);
  const [stream, setStream] = useState<MediaStream>();
  const [error, setError] = useState("");
  const blob = useRef<Blob>(null);
  const alive = useRef(true);
  const started = useRef(false);
  const finish = useRef<() => void>(undefined);

  const wait = (seconds: number) =>
    new Promise<void>((resolve) => {
      const end = Date.now() + seconds * 1000;
      const tick = () => {
        const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        setLeft(s);
        if (!s || !alive.current) resolve();
        else setTimeout(tick, 250);
      };
      tick();
    });

  /** Resolves at the time limit, on the Next button, or after the person spoke and then stayed quiet. */
  const listen = (seconds: number, analyser: AnalyserNode) =>
    new Promise<void>((resolve) => {
      const end = Date.now() + seconds * 1000;
      const quietMs = seconds >= 30 ? 3500 : 2500;
      const buf = new Float32Array(analyser.fftSize);
      let spoken = 0;
      let quietSince: number | null = null;
      const done = () => {
        clearInterval(timer);
        finish.current = undefined;
        resolve();
      };
      finish.current = done;
      const timer = setInterval(() => {
        const now = Date.now();
        const s = Math.max(0, Math.ceil((end - now) / 1000));
        setLeft(s);
        analyser.getFloatTimeDomainData(buf);
        const rms = Math.sqrt(buf.reduce((n, v) => n + v * v, 0) / buf.length);
        if (rms > SPEECH_LEVEL) {
          spoken += 100;
          quietSince = null;
        } else quietSince ??= now;
        if (!s || !alive.current || (spoken >= 600 && quietSince !== null && now - quietSince >= quietMs)) done();
      }, 100);
    });

  async function upload() {
    setPhase("saving");
    const fd = new FormData();
    fd.set("questionId", question.id);
    fd.set("audio", blob.current!, "answer.wav");
    const res = await fetch(`/api/english/attempts/${attemptId}/responses`, { method: "POST", body: fd }).catch(() => null);
    if (res?.ok) return router.refresh();
    setError((await res?.json().catch(() => null))?.error ?? "Network problem. Your recording is still here.");
    setPhase("failed");
  }

  async function run() {
    setError("");
    setPhase("loading");
    let media: MediaStream | undefined;
    let ctx: AudioContext | undefined;
    try {
      media = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!question.shown) {
        const res = await fetch(`/api/english/attempts/${attemptId}/prompt`);
        if (!res.ok) throw new Error("prompt");
        const audio = new Audio(URL.createObjectURL(await res.blob()));
        setPhase("playing");
        await new Promise<void>((resolve, reject) => {
          audio.onended = () => resolve();
          audio.onerror = () => reject(new Error("playback"));
          audio.play().catch(reject);
        });
      }
      if (!alive.current) return;
      if (question.prepSeconds) {
        setPhase("prep");
        await wait(question.prepSeconds);
      }
      if (!alive.current) return;
      await beep();
      ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      ctx.createMediaStreamSource(media).connect(analyser);
      const recorder = new MediaRecorder(media);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      const stopped = new Promise<void>((r) => (recorder.onstop = () => r()));
      recorder.start();
      setStream(media);
      setPhase("recording");
      await listen(question.responseSeconds, analyser);
      recorder.stop();
      await stopped;
      void beep();
      media.getTracks().forEach((t) => t.stop());
      setStream(undefined);
      blob.current = await toWav(new Blob(chunks, { type: recorder.mimeType }));
      if (alive.current) await upload();
    } catch {
      media?.getTracks().forEach((t) => t.stop());
      setStream(undefined);
      setError("The question could not be played or recorded. Check your microphone and sound, then press the button.");
      setPhase("idle");
    } finally {
      void ctx?.close();
    }
  }

  useEffect(() => {
    alive.current = true;
    // Questions after the first start by themselves: the browser already allowed sound on this page.
    if (number > 1 && !started.current) {
      started.current = true;
      void run();
    }
    return () => {
      alive.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const title = {
    idle: "Ready when you are",
    loading: "Getting ready",
    playing: "Listen carefully",
    prep: question.shown ? "Read the text silently" : "Get ready to answer",
    recording: "Speak now",
    saving: "Saving your answer",
    failed: "Your answer was not saved",
  }[phase];
  const sub = {
    idle: "Each question plays once. You will hear a beep, then speak.",
    loading: "",
    playing: "The question plays once.",
    prep: question.shown ? "You will read it aloud after the beep." : "Your answer starts after the beep.",
    recording: "Press Next when you finish, or just stop speaking.",
    saving: "",
    failed: "",
  }[phase];

  return (
    <div className="ea-run">
      <div className="ea-run-top">
        <span className="ea-chip">{question.section}</span>
        <span>
          Question {number} of {total}
        </span>
      </div>
      <div className="ea-seg" role="progressbar" aria-label="Test progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={number - 1}>
        {Array.from({ length: total }, (_, i) => (
          <i key={i} className={i < number - 1 ? "done" : i === number - 1 ? "now" : ""} />
        ))}
      </div>
      <div className="ea-stage" data-phase={phase}>
        {phase === "prep" || phase === "recording" ? (
          <Ring fraction={left / (phase === "prep" ? question.prepSeconds : question.responseSeconds)} seconds={left} />
        ) : phase === "playing" ? (
          <div className="ea-pulse" aria-hidden />
        ) : null}
        <p className="ea-status" role="status">{title}</p>
        {sub && <p className="ea-sub">{sub}</p>}
        {question.shown && phase !== "idle" && phase !== "loading" && <p className="ea-read">{question.shown}</p>}
        {stream && <Waveform stream={stream} />}
        {phase === "idle" && (
          <button className="btn lg" onClick={run}>
            {number === 1 ? "Begin" : "Play question"}
          </button>
        )}
        {phase === "recording" && (
          <button className="btn lg" onClick={() => finish.current?.()}>
            Next question
          </button>
        )}
        {phase === "failed" && (
          <button className="btn lg" onClick={upload}>
            Retry upload
          </button>
        )}
        {error && <p role="alert" style={{ color: "var(--err)" }}>{error}</p>}
      </div>
    </div>
  );
}
