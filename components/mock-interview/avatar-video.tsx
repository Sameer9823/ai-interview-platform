"use client";

import { useEffect, useRef, useState } from "react";
import { Track } from "livekit-client";
import { Icon } from "@/components/ui/icons";

type State = "connecting" | "waiting" | "live" | "audio-only" | "ended" | "error";

interface AvatarVideoProps {
  track: Track | null;
  state: State;
  error?: string | null;
  onRetry?: () => void;
  onContinueWithoutAvatar?: () => void;
}

export function AvatarVideo({ track, state, error, onRetry, onContinueWithoutAvatar }: AvatarVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (track && track.kind === Track.Kind.Video) {
      track.attach(video);
      video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    } else {
      video.srcObject = null;
      setIsPlaying(false);
    }

    return () => {
      if (video.srcObject) {
        video.srcObject = null;
      }
    };
  }, [track]);

  const getStatusText = () => {
    switch (state) {
      case "connecting": return "Connecting to interviewer...";
      case "waiting": return "Waiting for interviewer to join...";
      case "live": return "Interviewer is live";
      case "audio-only": return "Audio only - avatar unavailable";
      case "ended": return "Interview ended";
      case "error": return error || "Connection error";
      default: return "";
    }
  };

  const getStatusIcon = () => {
    switch (state) {
      case "connecting": return "loader";
      case "waiting": return "clock";
      case "live": return "video";
      case "audio-only": return "speaker-high";
      case "ended": return "stop-circle";
      case "error": return "warning";
      default: return "video";
    }
  };

  return (
    <div className="avatar-video-container" role="region" aria-label="Interviewer video" aria-live="polite">
      <div className="avatar-video-wrapper">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={false}
          className={`avatar-video ${isPlaying ? "playing" : ""} ${state === "audio-only" ? "audio-only" : ""}`}
          aria-hidden="true"
        />
        {(state === "connecting" || state === "waiting" || (state === "live" && !track)) && (
          <div className="avatar-skeleton" aria-hidden="true">
            <div className="skeleton-head"></div>
            <div className="skeleton-shoulders"></div>
            {(state === "live" && !track) && (
              <div className="avatar-credit-alert" role="alert">
                <Icon name="warning" size={20} />
                <span>Avatar unavailable — voice-only mode</span>
              </div>
            )}
          </div>
        )}
        {state === "audio-only" && (
          <div className="avatar-audio-only" aria-hidden="true">
            <div className="avatar-face">
              <div className="avatar-eyes">
                <span className="avatar-eye"></span>
                <span className="avatar-eye"></span>
              </div>
              <div className="avatar-mouth"></div>
            </div>
            <span style={{ fontSize: "0.75rem", marginTop: "12px", color: "var(--mut)" }}>Voice only</span>
          </div>
        )}
        {state === "ended" && (
          <div className="avatar-ended" aria-hidden="true">
            <Icon name="stop-circle" size={48} />
          </div>
        )}
      </div>
      <div className="avatar-status" aria-live="polite" aria-atomic="true">
        <Icon name={getStatusIcon()} size={16} />
        <span>{getStatusText()}</span>
      </div>
      {state === "error" && (
        <div className="avatar-error" role="alert">
          <p>{error}</p>
          <div className="avatar-error-actions">
            {onRetry && <button type="button" className="btn sm" onClick={onRetry}><Icon name="rotate-ccw" size={14} /> Retry</button>}
            {onContinueWithoutAvatar && <button type="button" className="btn o sm" onClick={onContinueWithoutAvatar}>Continue without avatar</button>}
          </div>
        </div>
      )}
    </div>
  );
}