"use client";

import { Icon } from "@astryxdesign/core/Icon";

const WaveformIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M3.5 13H2v-2h1.5v-2H2v-2h1.5V7H2V5.5H3.5v9H2v-2h1.5v-2H2v-2h1.5v-2zM7 17.5v-3.5H5.5V11h3v3.5H11V7h-3v3.5H7v6.5zM13 17.5v-3.5h-1.5V11h3v3.5H17V7h-3v3.5h4.5v3.5H13zM21.5 13H20v-2h1.5v-2H20v-2h1.5V7H20V5.5H21.5v9H20v-2h1.5v-2H20v-2h1.5v-2z" />
  </svg>
);

export function MockIllustration() {
  return (
    <figure className="lp-mock" aria-label="Illustration of the live interview screen" style={{ position: "relative" }}>
      <div className="lp-mock-top" style={{ display: "flex", gap: 12, marginBottom: 16, justifyContent: "flex-end" }}>
        <span className="chip" style={{ background: "var(--color-background-muted)", padding: "4px 12px", borderRadius: "999px", fontSize: 12 }}>Example session</span>
        <span className="vr-live" data-pulse="true" style={{ background: "var(--color-accent)", color: "var(--color-on-accent)", padding: "4px 12px", borderRadius: "999px", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center" }}>
          Live
        </span>
      </div>
      <div className="lp-mock-orb" aria-hidden="true" style={{ width: 200, height: 200, borderRadius: "50%", background: "radial-gradient(circle at 30% 30%, var(--color-accent), transparent 70%)", display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
        <span className="ring" style={{ position: "absolute", inset: 0, border: "2px solid var(--color-accent)", borderRadius: "50%", opacity: 0.3, animation: "pulse 2s ease-out infinite" }} />
        <span className="ring" style={{ position: "absolute", inset: 16, border: "2px solid var(--color-accent)", borderRadius: "50%", opacity: 0.2, animation: "pulse 2s ease-out infinite 0.5s" }} />
        <span className="core" style={{ position: "relative", zIndex: 1 }}>
          <Icon icon={WaveformIcon} size="lg" color="accent" />
        </span>
      </div>
      <div className="lp-bubble" style={{ background: "var(--color-background-card)", padding: 16, borderRadius: 16, border: "1px solid var(--color-border)" }}>
        <small style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 4 }}>Interviewer</small>
        Tell me about a time you had to change your approach halfway through a project.
      </div>
      <div className="lp-bubble you" style={{ background: "var(--color-accent)", color: "var(--color-on-accent)", padding: 16, borderRadius: 16, marginTop: 12, marginLeft: "auto", maxWidth: "70%", border: "1px solid var(--color-border)" }}>
        <small style={{ fontSize: 12, opacity: 0.8, display: "block", marginBottom: 4 }}>You</small>
        We were two weeks in when the requirements changed, so I split the work into…
      </div>
      <figcaption className="lp-mock-note" style={{ fontSize: 12, color: "var(--color-text-secondary)", textAlign: "center", marginTop: 12 }}>Illustration of the interview screen, not a real transcript.</figcaption>
    </figure>
  );
}
