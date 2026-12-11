"use client";

import { useEffect, useRef, useState } from "react";
import { Room, RoomEvent, Track } from "livekit-client";

type State = "connecting" | "waiting" | "live" | "ended" | "error";

export function AvatarStage({ sessionId }: { sessionId: string }) {
  const [state, setState] = useState<State>("connecting");
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const roomRef = useRef<Room | null>(null);

  useEffect(() => {
    let cancelled = false;
    const room = new Room();
    roomRef.current = room;

    (async () => {
      try {
        const res = await fetch("/api/mock-interviews/avatar/token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });
        if (!res.ok) throw new Error("Token request failed");
        const { token, url } = await res.json();
        await room.connect(url, token);
        if (cancelled) return;
        setState("waiting");
        room.on(RoomEvent.TrackSubscribed, (track) => {
          if (track.kind === Track.Kind.Video && videoRef.current) {
            track.attach(videoRef.current);
            setState("live");
          }
          if (track.kind === Track.Kind.Audio) {
            track.attach();
          }
        });
        await room.startAudio();
        room.localParticipant.setMicrophoneEnabled(true);
      } catch (e) {
        if (!cancelled) {
          setState("error");
          setError(e instanceof Error ? e.message : "Connection failed");
        }
      }
    })();

    return () => {
      cancelled = true;
      room.disconnect();
    };
  }, [sessionId]);

  return (
    <div>
      <p aria-live="polite">{state}</p>
      {error && <p role="alert">{error}</p>}
      <video ref={videoRef} autoPlay playsInline muted={false} />
      <button type="button" onClick={() => roomRef.current?.disconnect()}>
        End interview
      </button>
    </div>
  );
}
