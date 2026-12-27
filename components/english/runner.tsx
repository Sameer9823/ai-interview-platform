"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Waveform } from "./device-check";
import { toWav } from "@/lib/english/wav";

export interface RunnerQuestion {
  id: string;
  section: string;
  prepSeconds: number;
  responseSeconds: number;
}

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

/** Hands-free flow: the prompt plays once, a beep opens the answer window, a beep closes it, then the next question starts by itself. */
export function Runner({ attemptId, question, number, total }: { attemptId: string; question: RunnerQuestion; number: number; total: number }) {
  const router = useRouter();
  const [phase, setPhase] = useState<"idle" | "loading" | "playing" | "prep" | "recording" | "saving" | "failed">(number === 1 ? "idle" : "loading");
  const [left, setLeft] = useState(0);
  const [stream, setStream] = useState<MediaStream>();
  const [error, setError] = useState("");
  const blob = useRef<Blob>(null);
  const alive = useRef(true);
  const started = useRef(false);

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
    try {
      media = await navigator.mediaDevices.getUserMedia({ audio: true });
      const res = await fetch(`/api/english/attempts/${attemptId}/prompt`);
      if (!res.ok) throw new Error("prompt");
      const audio = new Audio(URL.createObjectURL(await res.blob()));
      setPhase("playing");
      await new Promise<void>((resolve, reject) => {
        audio.onended = () => resolve();
        audio.onerror = () => reject(new Error("playback"));
        audio.play().catch(reject);
      });
      if (!alive.current) return;
      if (question.prepSeconds) {
        setPhase("prep");
        await wait(question.prepSeconds);
      }
      if (!alive.current) return;
      await beep();
      const recorder = new MediaRecorder(media);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      const stopped = new Promise<void>((r) => (recorder.onstop = () => r()));
      recorder.start();
      setStream(media);
      setPhase("recording");
      await wait(question.responseSeconds);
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

  return (
    <div className="sx-card">
      <p className="mut">
        {question.section}: question {number} of {total}
      </p>
      <progress value={number - 1} max={total} aria-label="Test progress" style={{ width: "100%" }} />
      <p role="status">
        {{ idle: "Press the button to hear the question. It plays once.", loading: "Getting ready", playing: "Listen carefully", prep: `Get ready to answer: ${left}`, recording: `Speak now: ${left} seconds left`, saving: "Saving your answer", failed: "Your answer was not saved" }[phase]}
      </p>
      {stream && <Waveform stream={stream} />}
      {phase === "idle" && (
        <button className="btn" onClick={run}>
          {number === 1 ? "Begin" : "Play question"}
        </button>
      )}
      {phase === "failed" && (
        <button className="btn" onClick={upload}>
          Retry upload
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
