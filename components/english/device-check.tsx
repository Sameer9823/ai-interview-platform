"use client";
import { useEffect, useRef, useState } from "react";

export function speak(text: string) {
  // shortcut: browser voice, so the script reaches the client; serve recorded or synthesized audio before high-stakes use.
  return new Promise<void>((resolve, reject) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.onend = () => resolve();
    u.onerror = () => reject(new Error("Audio playback failed"));
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  });
}

export function Waveform({ stream }: { stream: MediaStream }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const audio = new AudioContext();
    const analyser = audio.createAnalyser();
    audio.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    let frame = 0;
    const draw = () => {
      const c = ref.current;
      if (!c) return;
      const g = c.getContext("2d");
      if (!g) return;
      analyser.getByteTimeDomainData(data);
      g.clearRect(0, 0, c.width, c.height);
      g.strokeStyle = getComputedStyle(c).color;
      g.beginPath();
      data.forEach((v, i) => g.lineTo((i / data.length) * c.width, (v / 255) * c.height));
      g.stroke();
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      void audio.close();
    };
  }, [stream]);
  return <canvas ref={ref} width={600} height={80} style={{ width: "100%" }} role="img" aria-label="Microphone level" />;
}

export function DeviceCheck() {
  const [stream, setStream] = useState<MediaStream>();
  const [error, setError] = useState("");
  useEffect(() => () => stream?.getTracks().forEach((t) => t.stop()), [stream]);
  return (
    <div className="sx-card">
      <h2>Check your sound</h2>
      <button type="button" className="btn o" onClick={() => speak("This is a speaker test.").catch((e) => setError(e.message))}>
        Play test sound
      </button>
      <button type="button" className="btn o" onClick={() => navigator.mediaDevices.getUserMedia({ audio: true }).then(setStream, () => setError("Microphone access was blocked. Allow it in your browser settings."))}>
        Test microphone
      </button>
      {stream && <Waveform stream={stream} />}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
