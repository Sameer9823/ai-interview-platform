"use client";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Button, Card, Badge, ProgressBar } from "@/components/ui";
import { useRealtimeInterview } from "@/lib/realtime/use-realtime-interview";

interface RealtimeInterviewRoomClientProps {
  sessionId: string;
  userId: string;
}

interface VoiceError {
  kind: string;
  message: string;
  retryable: boolean;
}

export function RealtimeInterviewRoomClient({ sessionId, userId }: RealtimeInterviewRoomClientProps) {
  const { state, turnOwner, isActive, error, transcript, micLevel, assistantLevel, muted, setMuted, start, stop } = useRealtimeInterview({ sessionId, userId });
  const [consentGiven, setConsentGiven] = useState(false);
  const [consentLoading, setConsentLoading] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const checkConsent = useCallback(async () => {
    try {
      const res = await fetch(`/api/mock-interviews/voice/consent?sessionId=${sessionId}`);
      const data = await res.json();
      setConsentGiven(!!data.hasConsent);
    } catch {
      setConsentGiven(false);
    }
  }, [sessionId]);

  useEffect(() => {
    checkConsent();
  }, [checkConsent]);

  const giveConsent = async () => {
    setConsentLoading(true);
    try {
      const res = await fetch("/api/mock-interviews/voice/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, version: "1.0", accepted: true }),
      });
      if (!res.ok) throw new Error("Failed");
      setConsentGiven(true);
    } catch {
      setLocalError("Failed to record consent");
    } finally {
      setConsentLoading(false);
    }
  };

  const handleStart = async () => { await start(); };
  const handleStop = async () => { 
    if (window.confirm("End this interview? You cannot resume after ending.")) {
      await stop(); 
    }
  };

  const voiceError = error as VoiceError | null;

  const getStateLabel = () => {
    switch (state) {
      case "idle": return "Ready to start";
      case "connecting": return "Connecting…";
      case "reconnecting": return "Reconnecting…";
      case "listening":
      case "user_speaking":
      case "assistant_speaking":
      case "thinking":
      case "interrupting": return "Live";
      case "error": return "Error";
      default: return state;
    }
  };

  const getOrbState = () => {
    if (isActive && turnOwner === "assistant") return "speaking";
    if (isActive && turnOwner === "user") return "listening";
    return "idle";
  };

  return (
    <div className="vr-shell">
      <header className="vr-header">
        <div className="vr-header-inner">
          <Link href="/mock-interviews" className="vr-back">
            ← Mock Interviews
          </Link>
          <div className="vr-stats">
            <div className="vr-stat">
              <strong className="tabular">{getStateLabel()}</strong>
            </div>
          </div>
        </div>
      </header>

      <main className="vr-main">
        {voiceError && (
          <Card className="vr-error" style={{ maxWidth: "100%" }}>
            <h2>Voice Session Error</h2>
            <p className="err">{voiceError.message}</p>
            {voiceError.retryable && (
              <Button className="primary" onClick={handleStart} style={{ marginTop: "16px" }}>Retry</Button>
            )}
            <Link href="/mock-interviews"><Button variant="outline" style={{ marginTop: "12px" }}>Back</Button></Link>
          </Card>
        )}

        {localError && !voiceError && (
          <div className="alert" style={{ marginBottom: "16px" }}>
            <strong>Error</strong>
            {localError}
            <Button variant="outline" small onClick={() => setLocalError(null)}>Dismiss</Button>
          </div>
        )}

        {!voiceError && !consentGiven && (
          <Card style={{ marginBottom: "16px", borderColor: "var(--accent)", background: "var(--accent-muted)" }}>
            <strong>Voice consent required</strong>
            <p className="mut" style={{ margin: "8px 0" }}>This interview records your voice. By continuing you agree to record and process your voice.</p>
            <Button className="primary" onClick={giveConsent} disabled={consentLoading}>
              {consentLoading ? "Recording consent…" : "I agree"}
            </Button>
          </Card>
        )}

        {!voiceError && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "16px", maxWidth: 500, margin: "0 auto 24px" }}>
            <div className={`orb ${getOrbState()}`} aria-label={turnOwner === "assistant" ? "Interviewer speaking" : turnOwner === "user" ? "Your turn to speak" : "Waiting to start"}>
              <span className="orb-label">
                {turnOwner === "assistant" ? "Interviewer" : turnOwner === "user" ? "You" : "Idle"}
              </span>
            </div>
            <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
              <Badge style={{ background: muted ? "var(--mut)" : "var(--accent)", color: muted ? "var(--bg)" : "var(--accent-fg)" }}>{muted ? "Muted" : "Live"}</Badge>
              <Button variant={muted ? "solid" : "outline"} onClick={() => setMuted(!muted)}>{muted ? "Unmute" : "Mute"}</Button>
            </div>
          </div>
        )}

        {!voiceError && (
          <Card style={{ marginBottom: "16px" }}>
            <div className="vr-card-head">
              <h3 style={{ margin: 0 }}>Live Transcript</h3>
            </div>
            <div style={{ maxHeight: 300, overflowY: "auto", border: "1px solid var(--line)", borderRadius: "var(--radius-md)", padding: "12px" }}>
              {transcript.length === 0 ? (
                <p className="mut" style={{ textAlign: "center", padding: "16px" }}>No transcript yet. Click Start to begin.</p>
              ) : (
                transcript.map(t => (
                  <div key={t.id} style={{ marginBottom: "8px", padding: "8px", background: t.status === "interrupted" ? "rgba(255, 125, 12, 0.1)" : "transparent", borderRadius: "var(--radius-sm)", borderLeft: `3px solid ${t.role === "user" ? "var(--accent)" : "var(--fg)"}` }}>
                    <div style={{ display: "flex", gap: "8px", alignItems: "baseline" }}>
                      <strong style={{ fontSize: "var(--text-sm)", color: t.role === "user" ? "var(--accent)" : "var(--fg)" }}>
                        {t.role === "user" ? "You" : "Interviewer"}
                      </strong>
                      <span className="mut" style={{ fontSize: "var(--text-xs)" }}>{t.status === "streaming" ? "…" : t.status === "interrupted" ? " (cut off)" : ""}</span>
                    </div>
                    <p style={{ margin: "4px 0 0 24px", whiteSpace: "pre-wrap" }}>{t.text}</p>
                  </div>
                ))
              )}
            </div>
          </Card>
        )}

        <div style={{ display: "flex", gap: "12px", justifyContent: "center", marginTop: "16px" }}>
          {!voiceError && state === "idle" && consentGiven && (
            <Button className="primary" size="lg" onClick={handleStart} style={{ minWidth: "200px" }}>Start Interview</Button>
          )}
          {!voiceError && isActive && state !== "error" && (
            <Button variant="danger" size="lg" onClick={handleStop} style={{ minWidth: "200px" }}>End Interview</Button>
          )}
          {voiceError && voiceError.retryable && (
            <Button className="primary" onClick={handleStart}>Retry</Button>
          )}
        </div>
      </main>
    </div>
  );
}