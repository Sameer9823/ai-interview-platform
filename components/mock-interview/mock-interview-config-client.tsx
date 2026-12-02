"use client";
import React, { useState } from "react";
import { Button, Card, ProgressBar, Badge } from "@/components/ui";
import { TextField, SelectField, TextAreaField } from "@/components/ui/field";
import { ChoiceGroup } from "@/components/ui/choice-group";

const MODES = [
  { value: "HR_BEHAVIORAL", label: "HR & Behavioral", description: "Behavioral and situational questions" },
  { value: "TECHNICAL", label: "Technical", description: "Technical concepts and knowledge" },
  { value: "CODING", label: "Coding", description: "Algorithm and coding challenges" },
  { value: "SYSTEM_DESIGN", label: "System Design", description: "Architecture and scalability" },
  { value: "MIXED", label: "Mixed", description: "Balanced mix of types" },
  { value: "CUSTOM", label: "Custom", description: "Fully customizable" },
];

const LANGUAGES = [
  { value: "en-US", label: "English (US)" },
  { value: "en-GB", label: "English (UK)" },
  { value: "hi-IN", label: "Hindi" },
  { value: "es-ES", label: "Spanish" },
  { value: "fr-FR", label: "French" },
  { value: "de-DE", label: "German" },
];

const VOICE_PROVIDERS = [
  { value: "BROWSER_NATIVE", label: "Browser (no key needed)" },
  { value: "OPENAI", label: "OpenAI" },
  { value: "ELEVENLABS", label: "ElevenLabs" },
  { value: "AZURE", label: "Azure" },
  { value: "GOOGLE_CLOUD", label: "Google Cloud" },
];

const TOPICS = ["Data Structures", "Algorithms", "System Design", "Databases", "API Design", "Testing", "Security", "Performance", "Frontend", "Backend", "DevOps", "ML/AI"];
const SKILLS = ["JavaScript", "TypeScript", "React", "Node.js", "Python", "SQL", "AWS", "Docker", "Kubernetes", "GraphQL", "REST API", "Microservices"];

interface MockInterviewConfigClientProps {
  careerStage?: string | null;
}

export function MockInterviewConfigClient({ careerStage }: MockInterviewConfigClientProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [form, setForm] = useState({
    mode: "MIXED",
    targetRole: "",
    careerLevel: "",
    jobDescription: "",
    durationMinutes: 30,
    questionCount: 10,
    topics: [] as string[],
    skills: [] as string[],
    codingLanguage: "",
    feedbackMode: "AT_END" as "AFTER_EACH" | "AT_END",
    interviewStyle: "STANDARD" as "SUPPORTIVE" | "STANDARD" | "CHALLENGING",
    difficulty: "MEDIUM" as "EASY" | "MEDIUM" | "HARD" | "ADAPTIVE",
    language: "en-US",
    voiceProvider: "BROWSER_NATIVE",
  });

  const handleNumberChange = (name: string, value: string) => {
    setForm(f => ({ ...f, [name]: parseInt(value) || 0 }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/mock-interviews/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          careerLevel: form.careerLevel || undefined,
          codingLanguage: form.codingLanguage || undefined,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Failed to create" }));
        throw new Error(err.error || "Failed to create interview");
      }
      const { mockInterview } = await res.json();
      window.location.href = `/mock-interviews/${mockInterview.id}`;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create interview");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: "720px", margin: "0 auto" }}>
      <form onSubmit={handleSubmit}>
        {/* Required fields section */}
        <Card style={{ marginBottom: "var(--space-6)" }}>
          <h2 style={{ marginBottom: "var(--space-2)" }}>Interview Setup</h2>
          <p className="mut" style={{ marginBottom: "var(--space-6)" }}>Configure your voice interview. All fields are required unless marked optional.</p>

          {/* Mode selection */}
          <div className="field">
            <label>Interview Mode</label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "var(--space-3)" }}>
              {MODES.map(mode => (
                <label key={mode.value} style={{ display: "flex", flexDirection: "column", padding: "var(--space-4)", border: `2px solid ${form.mode === mode.value ? "var(--accent)" : "var(--line)"}`, borderRadius: "var(--radius-lg)", cursor: "pointer", background: form.mode === mode.value ? "var(--accent-muted)" : "transparent", transition: "border-color var(--duration-ui) ease, background var(--duration-ui) ease" }}>
                  <input type="radio" name="mode" value={mode.value} checked={form.mode === mode.value} onChange={e => setForm(f => ({ ...f, mode: e.target.value }))} style={{ display: "none" }} />
                  <strong style={{ marginBottom: "var(--space-1)" }}>{mode.label}</strong>
                  <span className="mut" style={{ fontSize: "var(--text-sm)" }}>{mode.description}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Target role */}
          <TextField
            id="targetRole"
            label="Target Role *"
            value={form.targetRole}
            onChange={e => setForm(f => ({ ...f, targetRole: e.target.value }))}
            name="targetRole"
            placeholder="e.g., Senior Software Engineer"
            required
          />

          {/* Career level */}
          <SelectField
            id="careerLevel"
            label="Career Level"
            options={{ "": "Select level", BEGINNER: "Beginner (0-2 yrs)", INTERMEDIATE: "Intermediate (2-5 yrs)", ADVANCED: "Advanced (5+ yrs)" }}
            value={form.careerLevel}
            onChange={e => setForm(f => ({ ...f, careerLevel: e.target.value }))}
          />

          {/* Duration & Question count */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-4)", marginTop: "var(--space-4)" }}>
            <div className="field">
              <label htmlFor="durationMinutes">Duration (minutes) *</label>
              <input
                id="durationMinutes"
                type="number"
                min={15}
                max={90}
                value={form.durationMinutes}
                onChange={e => handleNumberChange("durationMinutes", e.target.value)}
                style={{ width: "100%", padding: "var(--space-2) var(--space-3)", border: "1px solid var(--field)", borderRadius: "var(--radius-md)", background: "transparent", color: "var(--fg)", font: "inherit", minHeight: "var(--touch-target)" }}
              />
            </div>
            <div className="field">
              <label htmlFor="questionCount">Question Count *</label>
              <input
                id="questionCount"
                type="number"
                min={3}
                max={20}
                value={form.questionCount}
                onChange={e => handleNumberChange("questionCount", e.target.value)}
                style={{ width: "100%", padding: "var(--space-2) var(--space-3)", border: "1px solid var(--field)", borderRadius: "var(--radius-md)", background: "transparent", color: "var(--fg)", font: "inherit", minHeight: "var(--touch-target)" }}
              />
            </div>
          </div>

          {/* Difficulty, Style, Feedback */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "var(--space-4)", marginTop: "var(--space-4)" }}>
            <SelectField
              id="difficulty"
              label="Difficulty *"
              options={{ EASY: "Easy", MEDIUM: "Medium", HARD: "Hard", ADAPTIVE: "Adaptive" }}
              value={form.difficulty}
              onChange={e => setForm(f => ({ ...f, difficulty: e.target.value as "EASY" | "MEDIUM" | "HARD" | "ADAPTIVE" }))}
            />
            <SelectField
              id="interviewStyle"
              label="Interview Style *"
              options={{ SUPPORTIVE: "Supportive", STANDARD: "Standard", CHALLENGING: "Challenging" }}
              value={form.interviewStyle}
              onChange={e => setForm(f => ({ ...f, interviewStyle: e.target.value as "SUPPORTIVE" | "STANDARD" | "CHALLENGING" }))}
            />
            <SelectField
              id="feedbackMode"
              label="Feedback Timing *"
              options={{ AFTER_EACH: "After Each Answer", AT_END: "At the End" }}
              value={form.feedbackMode}
              onChange={e => setForm(f => ({ ...f, feedbackMode: e.target.value as "AFTER_EACH" | "AT_END" }))}
            />
          </div>

          {/* Language & Voice Provider */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-4)", marginTop: "var(--space-4)" }}>
            <SelectField
              id="language"
              label="Language *"
              options={LANGUAGES.reduce((acc, l) => ({ ...acc, [l.value]: l.label }), {} as Record<string, string>)}
              value={form.language}
              onChange={e => setForm(f => ({ ...f, language: e.target.value }))}
            />
            <SelectField
              id="voiceProvider"
              label="Voice Provider *"
              options={VOICE_PROVIDERS.reduce((acc, v) => ({ ...acc, [v.value]: v.label }), {} as Record<string, string>)}
              value={form.voiceProvider}
              onChange={e => setForm(f => ({ ...f, voiceProvider: e.target.value }))}
            />
          </div>

          {/* Advanced options disclosure */}
          <details className="disclosure" style={{ marginTop: "var(--space-6)" }}>
            <summary>Advanced options</summary>
            <div className="disclosure-content">
              <SelectField
                id="codingLanguage"
                label="Coding Language (for coding interviews)"
                options={{ "": "Auto-detect", javascript: "JavaScript", typescript: "TypeScript", python: "Python", java: "Java", cpp: "C++", go: "Go", rust: "Rust" }}
                value={form.codingLanguage}
                onChange={e => setForm(f => ({ ...f, codingLanguage: e.target.value }))}
              />

              <div className="field">
                <label>Focus Topics</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
                  {TOPICS.map(t => (
                    <label key={t} style={{ display: "flex", alignItems: "center", gap: "var(--space-1)", padding: "var(--space-1) var(--space-2)", border: "1px solid var(--line)", borderRadius: "var(--radius-md)", cursor: "pointer", background: form.topics.includes(t) ? "var(--accent-muted)" : "transparent", borderColor: form.topics.includes(t) ? "var(--accent)" : "var(--line)" }}>
                      <input type="checkbox" checked={form.topics.includes(t)} onChange={e => setForm(f => ({ ...f, topics: e.target.checked ? [...f.topics, t] : f.topics.filter(v => v !== t) }))} />
                      {t}
                    </label>
                  ))}
                </div>
              </div>

              <div className="field">
                <label>Focus Skills</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
                  {SKILLS.map(s => (
                    <label key={s} style={{ display: "flex", alignItems: "center", gap: "var(--space-1)", padding: "var(--space-1) var(--space-2)", border: "1px solid var(--line)", borderRadius: "var(--radius-md)", cursor: "pointer", background: form.skills.includes(s) ? "var(--accent-muted)" : "transparent", borderColor: form.skills.includes(s) ? "var(--accent)" : "var(--line)", fontSize: "var(--text-sm)" }}>
                      <input type="checkbox" checked={form.skills.includes(s)} onChange={e => setForm(f => ({ ...f, skills: e.target.checked ? [...f.skills, s] : f.skills.filter(v => v !== s) }))} />
                      {s}
                    </label>
                  ))}
                </div>
              </div>

              <TextAreaField
                id="jobDescription"
                label="Job Description (optional)"
                value={form.jobDescription}
                onChange={e => setForm(f => ({ ...f, jobDescription: e.target.value }))}
                name="jobDescription"
                placeholder="Paste a job description to tailor the interview..."
                rows={4}
              />
            </div>
          </details>
        </Card>

        {/* Error display */}
        {error && (
          <div className="alert" role="alert" style={{ marginBottom: "var(--space-4)" }}>
            <strong>Error</strong>
            {error}
          </div>
        )}

        {/* Submit */}
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <Button type="submit" className="primary" disabled={loading} style={{ minWidth: "180px" }}>
            {loading ? "Creating…" : "Start Interview"}
          </Button>
        </div>
      </form>
    </div>
  );
}