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
      alert("Failed to record consent");
    } finally {
      setConsentLoading(false);
    }
  };

  const handleStart = async () => { await start(); };
  const handleStop = async () => { await stop(); };

  const voiceError = error as VoiceError | null;

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh", maxWidth: "72rem", margin: "0 auto", width: "100%" }}>
      <header style={{ position: "sticky", top: 0, zIndex: 100, background: "var(--color-background)", borderBottom: "1px solid var(--color-border)", padding: "12px 16px" }}>
        <div style={{ maxWidth: "72rem", margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <Link href="/mock-interviews" style={{ textDecoration: "none", color: "var(--color-text-muted)" }}>← Mock Interviews</Link>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <span style={{ fontWeight: 600, fontSize: "1.1rem" }}>
              {state === "idle" ? "Ready to start" : state === "connecting" ? "Connecting…" : state === "reconnecting" ? "Reconnecting…" : "Live"}
            </span>
          </div>
        </div>
      </header>

      <main style={{ flex: 1, padding: "24px 16px", width: "100%" }}>
        {voiceError && (
          <Card style={{ padding: 24, textAlign: "center", borderColor: "var(--color-error)", background: "var(--color-error-bg)", marginBottom: 16 }}>
            <h2>Voice Session Error</h2>
            <p className="err">{voiceError.message}</p>
            {voiceError.retryable && <Button variant="solid" onClick={handleStart} style={{ marginTop: 16 }}>Retry</Button>}
            <Link href="/mock-interviews"><Button variant="outline" style={{ marginTop: 16 }}>Back</Button></Link>
          </Card>
        )}

        {!voiceError && !consentGiven && (
          <Card style={{ marginBottom: 16, padding: 16, background: "var(--color-warning-bg)", borderColor: "var(--color-warning)" }}>
            <strong>Voice consent required</strong>
            <p className="mut" style={{ margin: "8px 0" }}>This interview records your voice. By continuing you agree to record and process your voice.</p>
            <Button variant="solid" onClick={giveConsent} disabled={consentLoading}>{consentLoading ? "Recording consent…" : "I agree"}</Button>
          </Card>
        )}

        {!voiceError && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, maxWidth: 500, margin: "0 auto 24px" }}>
            <div style={{ position: "relative", width: 120, height: 120 }}>
              <svg viewBox="0 0 120 120" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
                <circle cx="60" cy="60" r="50" fill="none" stroke="var(--color-border)" strokeWidth="8" />
                <circle
                  cx="60" cy="60" r="50"
                  fill="none"
                  stroke={turnOwner === "assistant" ? "var(--color-primary)" : turnOwner === "user" ? "var(--color-success)" : "var(--color-text-muted)"}
                  strokeWidth="8"
                  strokeDasharray={2 * Math.PI * 50}
                  strokeDashoffset={2 * Math.PI * 50 * (1 - (turnOwner === "assistant" ? assistantLevel() : turnOwner === "user" ? micLevel() : 0) / 100)}
                  strokeLinecap="round"
                  style={{ transition: "stroke-dashoffset 50ms linear", filter: "drop-shadow(0 0 8px currentColor)" }}
                />
              </svg>
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.75rem", fontWeight: 600, textTransform: "uppercase", color: "var(--color-text-muted)" }}>
                {turnOwner === "assistant" ? "Interviewer" : turnOwner === "user" ? "You" : "Idle"}
              </div>
            </div>
            <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
              <Badge style={{ background: muted ? "var(--color-text-muted)" : "var(--color-success)" }}>{muted ? "Muted" : "Live"}</Badge>
              <Button variant={muted ? "solid" : "outline"} onClick={() => setMuted(!muted)}>{muted ? "Unmute" : "Mute"}</Button>
            </div>
          </div>
        )}

        {!voiceError && (
          <Card style={{ maxWidth: "100%", marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>Live Transcript</h3>
              <ProgressBar percent={0} />
            </div>
            <div style={{ maxHeight: 300, overflowY: "auto", border: "1px solid var(--color-border)", borderRadius: 8, padding: 12 }}>
              {transcript.length === 0 ? (
                <p className="mut" style={{ textAlign: "center", padding: 16 }}>No transcript yet. Click Start to begin.</p>
              ) : (
                transcript.map(t => (
                  <div key={t.id} style={{ marginBottom: 8, padding: 8, background: t.status === "interrupted" ? "var(--color-warning-bg)" : "transparent", borderRadius: 4, borderLeft: t.role === "user" ? "3px solid var(--color-success)" : "3px solid var(--color-primary)" }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
                      <strong style={{ fontSize: "0.85rem", color: t.role === "user" ? "var(--color-success)" : "var(--color-primary)" }}>
                        {t.role === "user" ? "You" : "Interviewer"}
                      </strong>
                      <span className="mut" style={{ fontSize: "0.75rem" }}>{t.status === "streaming" ? "…" : t.status === "interrupted" ? " (cut off)" : ""}</span>
                    </div>
                    <p style={{ margin: "4px 0 0 24px", whiteSpace: "pre-wrap" }}>{t.text}</p>
                  </div>
                ))
              )}
            </div>
          </Card>
        )}

        <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 8 }}>
          {!voiceError && state === "idle" && consentGiven && (
            <Button variant="solid" size="lg" onClick={handleStart} style={{ minWidth: 200 }}>Start Interview</Button>
          )}
          {!voiceError && isActive && state !== "error" && (
            <Button variant="danger" size="lg" onClick={handleStop} style={{ minWidth: 200 }}>End Interview</Button>
          )}
          {voiceError && voiceError.retryable && (
            <Button variant="solid" onClick={handleStart}>Retry</Button>
          )}
        </div>
      </main>
    </div>
  );
}