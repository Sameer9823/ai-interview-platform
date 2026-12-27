"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { InlineError } from "@/components/ui/states";
import { useRealtimeInterview } from "@/lib/realtime/use-realtime-interview";
import { useLivekitInterview } from "@/lib/realtime/use-livekit-interview";
import { AvatarVideo } from "@/components/mock-interview/avatar-video";

type Mode = "off" | "livekit";

interface RealtimeInterviewRoomClientProps {
  sessionId: string;
  userId: string;
  mode?: Mode;
}

interface VoiceError {
  kind: string;
  message: string;
  retryable: boolean;
}

const COPY: Record<string, [string, string]> = {
  idle: ["Ready when you are", "Press start. The interviewer speaks first."],
  connecting: ["Connecting", "Setting up a secure voice connection."],
  reconnecting: ["Reconnecting", "Hold on while the connection is restored."],
  listening: ["Listening", "Answer out loud whenever you are ready."],
  user_speaking: ["You are speaking", "Take your time. The interviewer will wait."],
  thinking: ["Thinking", "The interviewer is preparing the next question."],
  assistant_speaking: ["Interviewer is speaking", "Listen to the question, then answer out loud."],
  interrupting: ["Interviewer is listening", "Go ahead."],
  error: ["Something went wrong", "See the message below."],
};

const AVATAR_CONSENT_COPY = {
  title: "Before we use your microphone and camera",
  items: [
    "This is a live voice interview with a realistic AI avatar. Your voice and video are streamed to LiveKit, OpenAI, and HeyGen (LiveAvatar) while you talk.",
    "We save a text transcript of the interview so it can be scored. We do not store raw audio or video.",
    "You can mute the microphone or end the interview at any time.",
  ],
};

export function RealtimeInterviewRoomClient({ sessionId, userId, mode = "off" }: RealtimeInterviewRoomClientProps) {
  const isLiveKit = mode === "livekit";

  const realtimeHook = useRealtimeInterview({ sessionId, userId });
  const livekitHook = useLivekitInterview({ sessionId, userId });

  const hook = isLiveKit ? livekitHook : realtimeHook;
  const { state, turnOwner, isActive, error, transcript, micLevel, assistantLevel, muted, setMuted, start, stop } = hook;

  const [consentGiven, setConsentGiven] = useState<boolean | null>(null);
  const [consentLoading, setConsentLoading] = useState(false);
  const [consentError, setConsentError] = useState(false);
  const [ending, setEnding] = useState(false);
  const [avatarState, setAvatarState] = useState<"connecting" | "waiting" | "live" | "audio-only" | "ended" | "error">("connecting");
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const orbRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const levels = useRef({ turnOwner, micLevel, assistantLevel, muted });

  useEffect(() => {
    let alive = true;
    fetch(`/api/mock-interviews/voice/consent?sessionId=${sessionId}`)
      .then((res) => res.json())
      .then((data) => alive && setConsentGiven(!!data.hasConsent))
      .catch(() => alive && setConsentGiven(false));
    return () => {
      alive = false;
    };
  }, [sessionId]);

  const giveConsent = async () => {
    setConsentLoading(true);
    setConsentError(false);
    try {
      const res = await fetch("/api/mock-interviews/voice/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, version: "1.0", accepted: true }),
      });
      if (!res.ok) throw new Error("consent");
      setConsentGiven(true);
    } catch {
      setConsentError(true);
    } finally {
      setConsentLoading(false);
    }
  };

  // Audio level drives a CSS variable directly, so the orb moves without re-rendering React.
  useEffect(() => {
    levels.current = { turnOwner, micLevel, assistantLevel, muted };
  });
  useEffect(() => {
    const orb = orbRef.current;
    if (!orb) return;
    if (!isActive || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      orb.style.setProperty("--level", "0");
      return;
    }
    let raf = 0;
    const tick = () => {
      const l = levels.current;
      const raw = l.turnOwner === "assistant" ? l.assistantLevel() : l.turnOwner === "user" && !l.muted ? l.micLevel() : 0;
      orb.style.setProperty("--level", String(Math.min(1, Math.max(0, raw / 100))));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isActive]);

  // Keep the newest turn in view.
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [transcript]);

  // The transcript lives in this tab until the interview ends, so warn before leaving mid interview.
  useEffect(() => {
    if (!isActive) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isActive]);

  // Avatar state tracking for LiveKit mode
  useEffect(() => {
    if (!isLiveKit) return;
    const voiceError = error as VoiceError | null;
    if (voiceError) {
      if (voiceError.kind === "no_interviewer") {
        setAvatarState("error");
        setAvatarError(voiceError.message);
      } else if (voiceError.kind === "permission_denied" || voiceError.kind === "microphone_unavailable") {
        setAvatarState("error");
        setAvatarError(voiceError.message);
      } else {
        setAvatarState("error");
        setAvatarError(voiceError.message);
      }
    } else if (isActive) {
      if (state === "connecting") setAvatarState("connecting");
      else if (state === "listening" || state === "user_speaking" || state === "assistant_speaking" || state === "thinking" || state === "interrupting") {
        setAvatarState("live");
      }
    } else if (state === "idle") {
      setAvatarState("connecting");
    }
  }, [isLiveKit, isActive, state, error]);

  const handleAvatarRetry = () => {
    setAvatarError(null);
    setAvatarState("connecting");
    void start();
  };

  const handleContinueWithoutAvatar = () => {
    window.location.href = `/mock-interviews/${sessionId}?mode=off`;
  };

  const confirmEnd = async () => {
    setEnding(true);
    dialogRef.current?.close();
    await stop();
  };

  const voiceError = error as VoiceError | null;
  const [title, sub] = COPY[state] ?? COPY.idle!;
  const live = state === "assistant_speaking" || state === "user_speaking";
  const owner = turnOwner === "assistant" ? "assistant" : turnOwner === "user" ? "user" : "none";
  const showStart = !voiceError && state === "idle" && consentGiven === true;

  return (
    <div className="vr-shell">
      <header className="vr-header">
        <div className="vr-header-inner">
          <div className="vr-header-left">
            {isActive ? (
              <button type="button" className="vr-back" style={{ background: "none", border: 0, cursor: "pointer" }} onClick={() => dialogRef.current?.showModal()}>
                <Icon name="arrow-left" size={16} />
                Interviews
              </button>
            ) : (
              <Link className="vr-back" href="/mock-interviews">
                <Icon name="arrow-left" size={16} />
                Interviews
              </Link>
            )}
            <div className="vr-title">
              <b>Live interview</b>
              <span>{isLiveKit ? "Avatar interviewer" : "Voice conversation"}</span>
            </div>
          </div>
          <span className="vr-live" data-quiet={isActive && state !== "error" ? undefined : "true"} data-pulse={live ? "true" : undefined}>
            {state === "idle" ? "Ready" : state === "connecting" ? "Connecting" : state === "reconnecting" ? "Reconnecting" : state === "error" ? "Stopped" : "Live"}
          </span>
        </div>
      </header>

      <main id="main" className="rt-main" style={{ gridTemplateColumns: !voiceError && consentGiven === false ? "1fr" : undefined }}>
        {voiceError && (
          <div style={{ gridColumn: "1 / -1" }}>
            <InlineError title={voiceError.message} onRetry={voiceError.retryable ? () => void start() : undefined}>
              <Link href="/mock-interviews">Back to your interviews</Link>
            </InlineError>
          </div>
        )}

        {!voiceError && consentGiven === false && (
          <section className="vr-consent" aria-labelledby="consent-title" style={{ margin: "0 auto" }}>
            <h2 id="consent-title">{isLiveKit ? AVATAR_CONSENT_COPY.title : "Before we use your microphone"}</h2>
            <p>{isLiveKit ? "This is a live voice interview with a realistic AI avatar. Here is what happens when you start:" : "This is a live voice interview. Here is what happens when you start:"}</p>
            <ul>
              {isLiveKit ? AVATAR_CONSENT_COPY.items.map((item, i) => <li key={i}>{item}</li>) : (
                <>
                  <li>Your voice is streamed to OpenAI&rsquo;s speech service while you talk, so the interviewer can hear you.</li>
                  <li>We save a text transcript of the interview so it can be scored.</li>
                  <li>You can mute the microphone or end the interview at any time.</li>
                </>
              )}
            </ul>
            {consentError && <InlineError title="We could not save your choice">Check your connection and try again.</InlineError>}
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <button type="button" className="btn lg" onClick={giveConsent} disabled={consentLoading}>
                {consentLoading ? "Saving" : "I agree, continue"}
              </button>
              <Link className="btn o lg" href="/mock-interviews">
                Not now
              </Link>
            </div>
          </section>
        )}

        {!voiceError && consentGiven !== false && (
          <>
            <section className="rt-stage" aria-label="Interview status">
              {isLiveKit ? (
                <div className="avatar-stage-wrapper">
                  <AvatarVideo
                    track={isLiveKit ? (livekitHook.avatarTrack ?? null) : null}
                    state={avatarState}
                    error={avatarError}
                    onRetry={handleAvatarRetry}
                    onContinueWithoutAvatar={handleContinueWithoutAvatar}
                  />
                  <div aria-live="polite">
                    <p className="rt-state">{title}</p>
                    <p className="rt-sub">{sub}</p>
                  </div>
                  {muted && isActive && <span className="chip" data-tone="warn">Microphone muted</span>}
                </div>
              ) : (
                <>
                  <div ref={orbRef} className="rt-orb" data-live={live ? "true" : undefined} data-owner={owner}>
                    <div className="rt-core">
                      <Icon name={owner === "user" ? (muted ? "microphone-slash" : "microphone") : owner === "assistant" ? "speaker-high" : "waveform"} size={40} />
                    </div>
                  </div>
                  <div aria-live="polite">
                    <p className="rt-state">{title}</p>
                    <p className="rt-sub">{sub}</p>
                  </div>
                  {muted && isActive && <span className="chip" data-tone="warn">Microphone muted</span>}
                </>
              )}
              <div className="rt-controls">
                {showStart && (
                  <button type="button" className="btn lg" onClick={() => void start()}>
                    <Icon name="play" size={20} />
                    Start interview
                  </button>
                )}
                {isActive && state !== "error" && (
                  <>
                    <button
                      type="button"
                      className="ico-btn"
                      aria-pressed={muted}
                      aria-label={muted ? "Unmute microphone" : "Mute microphone"}
                      onClick={() => setMuted(!muted)}
                    >
                      <Icon name={muted ? "microphone-slash" : "microphone"} size={20} />
                    </button>
                    <button type="button" className="btn danger o" disabled={ending} onClick={() => dialogRef.current?.showModal()}>
                      <Icon name="stop" size={20} />
                      {ending ? "Ending" : "End interview"}
                    </button>
                  </>
                )}
              </div>
            </section>

            <section className="rt-panel" aria-labelledby="log-title">
              <div className="rt-panel-head">
                <h2 id="log-title">Live transcript</h2>
                <span className="chip">{transcript.length} {transcript.length === 1 ? "turn" : "turns"}</span>
              </div>
              <div ref={logRef} className="rt-log" role="log" aria-live="polite" aria-relevant="additions" tabIndex={0} aria-label="Interview transcript">
                {transcript.length === 0 ? (
                  <p className="mut" style={{ padding: 16, textAlign: "center" }}>
                    Your conversation will appear here as you talk.
                  </p>
                ) : (
                  transcript.map((t) => (
                    <div className="rt-turn" key={t.id} data-role={t.role} data-status={t.status}>
                      <span className="rt-who">
                        {t.role === "user" ? "You" : "Interviewer"}
                        {t.status === "interrupted" ? " (cut off)" : ""}
                      </span>
                      <p className="rt-text">{t.text}</p>
                    </div>
                  ))
                )}
              </div>
            </section>
          </>
        )}
      </main>

      <dialog ref={dialogRef} className="vr-dialog" aria-labelledby="end-title">
        <h2 id="end-title">End this interview?</h2>
        <p>Your answers so far will be scored and you will see your results. You cannot restart this interview afterwards.</p>
        <div className="vr-dialog-actions">
          <button type="button" className="btn o" onClick={() => dialogRef.current?.close()}>
            Keep going
          </button>
          <button type="button" className="btn danger" onClick={() => void confirmEnd()}>
            End and see results
          </button>
        </div>
      </dialog>
    </div>
  );
}
