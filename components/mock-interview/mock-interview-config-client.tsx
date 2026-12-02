"use client";
import React, { useState } from "react";
import { Button, Card, ProgressBar, Input, Textarea, Select } from "@/components/ui";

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

interface MockInterviewConfigClientProps {
  careerStage?: string | null;
}

export function MockInterviewConfigClient({ careerStage }: MockInterviewConfigClientProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  if (step === 1) {
    return (
      <div style={{ maxWidth: "640px", margin: "0 auto" }}>
        <div style={{ marginBottom: 24 }}>
          <ProgressBar percent={33} />
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontSize: "0.85rem", color: "var(--color-text-muted)" }}>
            <span>1. Mode & Role</span>
            <span>2. Settings</span>
            <span>3. Review</span>
          </div>
        </div>
        <Card style={{ padding: 24 }}>
          <h2 style={{ marginBottom: 8 }}>Choose Interview Mode</h2>
          <p className="mut" style={{ marginBottom: 24 }}>Every interview is a voice interview. Select the type of interview you want to practice.</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
            {MODES.map(mode => (
              <label key={mode.value} style={{ display: "flex", flexDirection: "column", padding: "16px", border: `2px solid ${form.mode === mode.value ? "var(--brand)" : "var(--color-border)"}`, borderRadius: "8px", cursor: "pointer", background: form.mode === mode.value ? "var(--color-brand-bg)" : "transparent", transition: "all 0.15s" }}>
                <input type="radio" name="mode" value={mode.value} checked={form.mode === mode.value} onChange={e => setForm(f => ({ ...f, mode: e.target.value }))} style={{ display: "none" }} />
                <strong style={{ marginBottom: 4 }}>{mode.label}</strong>
                <span className="mut" style={{ fontSize: "0.85rem" }}>{mode.description}</span>
              </label>
            ))}
          </div>
          <div style={{ marginTop: 24 }}>
            <label style={{ display: "block", marginBottom: 8, fontWeight: 500 }}>Target Role *</label>
            <Input value={form.targetRole} onChange={e => setForm(f => ({ ...f, targetRole: e.target.value }))} name="targetRole" placeholder="e.g., Senior Software Engineer" required />
          </div>
          <div style={{ marginTop: 16 }}>
            <label style={{ display: "block", marginBottom: 8, fontWeight: 500 }}>Career Level</label>
            <Select options={[{ value: "", label: "Select level" }, { value: "BEGINNER", label: "Beginner (0-2 yrs)" }, { value: "INTERMEDIATE", label: "Intermediate (2-5 yrs)" }, { value: "ADVANCED", label: "Advanced (5+ yrs)" }]} value={form.careerLevel} onChange={e => setForm(f => ({ ...f, careerLevel: e.target.value }))} />
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 24 }}>
            <Button variant="solid" onClick={() => setStep(2)} disabled={!form.targetRole}>Continue</Button>
          </div>
        </Card>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div style={{ maxWidth: "640px", margin: "0 auto" }}>
        <div style={{ marginBottom: 24 }}>
          <ProgressBar percent={66} />
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontSize: "0.85rem", color: "var(--color-text-muted)" }}>
            <span>1. Mode & Role</span>
            <span>2. Settings</span>
            <span>3. Review</span>
          </div>
        </div>
        <Card style={{ padding: 24 }}>
          <h2 style={{ marginBottom: 8 }}>Interview Settings</h2>
          <p className="mut" style={{ marginBottom: 24 }}>Configure the details of your voice interview session.</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            <div>
              <label style={{ display: "block", marginBottom: 8, fontWeight: 500 }}>Duration (minutes) *</label>
              <Input type="number" value={form.durationMinutes} onChange={e => handleNumberChange("durationMinutes", e.target.value)} min={15} max={90} />
            </div>
            <div>
              <label style={{ display: "block", marginBottom: 8, fontWeight: 500 }}>Question Count *</label>
              <Input type="number" value={form.questionCount} onChange={e => handleNumberChange("questionCount", e.target.value)} min={3} max={20} />
            </div>
            <div>
              <label style={{ display: "block", marginBottom: 8, fontWeight: 500 }}>Difficulty *</label>
              <Select options={[{ value: "EASY", label: "Easy" }, { value: "MEDIUM", label: "Medium" }, { value: "HARD", label: "Hard" }, { value: "ADAPTIVE", label: "Adaptive" }]} value={form.difficulty} onChange={e => setForm(f => ({ ...f, difficulty: e.target.value as "EASY" | "MEDIUM" | "HARD" | "ADAPTIVE" }))} />
            </div>
            <div>
              <label style={{ display: "block", marginBottom: 8, fontWeight: 500 }}>Interview Style *</label>
              <Select options={[{ value: "SUPPORTIVE", label: "Supportive" }, { value: "STANDARD", label: "Standard" }, { value: "CHALLENGING", label: "Challenging" }]} value={form.interviewStyle} onChange={e => setForm(f => ({ ...f, interviewStyle: e.target.value as "SUPPORTIVE" | "STANDARD" | "CHALLENGING" }))} />
            </div>
            <div>
              <label style={{ display: "block", marginBottom: 8, fontWeight: 500 }}>Feedback Timing *</label>
              <Select options={[{ value: "AFTER_EACH", label: "After Each Answer" }, { value: "AT_END", label: "At the End" }]} value={form.feedbackMode} onChange={e => setForm(f => ({ ...f, feedbackMode: e.target.value as "AFTER_EACH" | "AT_END" }))} />
            </div>
            <div>
              <label style={{ display: "block", marginBottom: 8, fontWeight: 500 }}>Language *</label>
              <Select options={LANGUAGES} value={form.language} onChange={e => setForm(f => ({ ...f, language: e.target.value }))} />
            </div>
            <div>
              <label style={{ display: "block", marginBottom: 8, fontWeight: 500 }}>Voice Provider *</label>
              <Select options={VOICE_PROVIDERS} value={form.voiceProvider} onChange={e => setForm(f => ({ ...f, voiceProvider: e.target.value }))} />
            </div>
            <div>
              <label style={{ display: "block", marginBottom: 8, fontWeight: 500 }}>Coding Language (for coding interviews)</label>
              <Select options={[{ value: "", label: "Auto-detect" }, { value: "javascript", label: "JavaScript" }, { value: "typescript", label: "TypeScript" }, { value: "python", label: "Python" }, { value: "java", label: "Java" }, { value: "cpp", label: "C++" }, { value: "go", label: "Go" }, { value: "rust", label: "Rust" }]} value={form.codingLanguage} onChange={e => setForm(f => ({ ...f, codingLanguage: e.target.value }))} />
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ display: "block", marginBottom: 8, fontWeight: 500 }}>Focus Topics</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {["Data Structures", "Algorithms", "System Design", "Databases", "API Design", "Testing", "Security", "Performance", "Frontend", "Backend", "DevOps", "ML/AI"].map(t => (
                  <label key={t} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", border: "1px solid var(--color-border)", borderRadius: "6px", cursor: "pointer", background: form.topics.includes(t) ? "var(--color-brand-bg)" : "transparent" }}>
                    <input type="checkbox" checked={form.topics.includes(t)} onChange={e => setForm(f => ({ ...f, topics: e.target.checked ? [...f.topics, t] : f.topics.filter(v => v !== t) }))} />
                    {t}
                  </label>
                ))}
              </div>
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ display: "block", marginBottom: 8, fontWeight: 500 }}>Focus Skills</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {["JavaScript", "TypeScript", "React", "Node.js", "Python", "SQL", "AWS", "Docker", "Kubernetes", "GraphQL", "REST API", "Microservices"].map(s => (
                  <label key={s} style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 10px", border: "1px solid var(--color-border)", borderRadius: "4px", cursor: "pointer", background: form.skills.includes(s) ? "var(--color-brand-bg)" : "transparent", fontSize: "0.85rem" }}>
                    <input type="checkbox" checked={form.skills.includes(s)} onChange={e => setForm(f => ({ ...f, skills: e.target.checked ? [...f.skills, s] : f.skills.filter(v => v !== s) }))} />
                    {s}
                  </label>
                ))}
              </div>
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ display: "block", marginBottom: 8, fontWeight: 500 }}>Job Description (optional)</label>
              <Textarea value={form.jobDescription} onChange={e => setForm(f => ({ ...f, jobDescription: e.target.value }))} name="jobDescription" placeholder="Paste a job description to tailor the interview..." rows={4} />
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
              <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
              <Button variant="solid" onClick={() => setStep(3)}>Continue</Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "640px", margin: "0 auto" }}>
      <div style={{ marginBottom: 24 }}>
        <ProgressBar percent={100} />
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontSize: "0.85rem", color: "var(--color-text-muted)" }}>
          <span>1. Mode & Role</span>
          <span>2. Settings</span>
          <span>3. Review</span>
        </div>
      </div>
      <Card style={{ padding: 24 }}>
        <h2 style={{ marginBottom: 8 }}>Review Configuration</h2>
        <p className="mut" style={{ marginBottom: 24 }}>Please review your voice interview settings before starting.</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
          <div>
            <div className="mut" style={{ marginBottom: 4 }}>Mode</div>
            <strong>{MODES.find(m => m.value === form.mode)?.label}</strong>
          </div>
          <div>
            <div className="mut" style={{ marginBottom: 4 }}>Target Role</div>
            <strong>{form.targetRole || "Not specified"}</strong>
          </div>
          <div>
            <div className="mut" style={{ marginBottom: 4 }}>Duration</div>
            <strong>{form.durationMinutes} minutes</strong>
          </div>
          <div>
            <div className="mut" style={{ marginBottom: 4 }}>Questions</div>
            <strong>{form.questionCount}</strong>
          </div>
          <div>
            <div className="mut" style={{ marginBottom: 4 }}>Difficulty</div>
            <strong>{form.difficulty}</strong>
          </div>
          <div>
            <div className="mut" style={{ marginBottom: 4 }}>Style</div>
            <strong>{form.interviewStyle}</strong>
          </div>
          <div>
            <div className="mut" style={{ marginBottom: 4 }}>Feedback</div>
            <strong>{form.feedbackMode === "AFTER_EACH" ? "After Each" : "At End"}</strong>
          </div>
          <div>
            <div className="mut" style={{ marginBottom: 4 }}>Language</div>
            <strong>{LANGUAGES.find(l => l.value === form.language)?.label || form.language}</strong>
          </div>
          <div>
            <div className="mut" style={{ marginBottom: 4 }}>Voice Provider</div>
            <strong>{VOICE_PROVIDERS.find(v => v.value === form.voiceProvider)?.label || form.voiceProvider}</strong>
          </div>
          <div>
            <div className="mut" style={{ marginBottom: 4 }}>Coding Language</div>
            <strong>{form.codingLanguage || "Auto-detect"}</strong>
          </div>
          <div>
            <div className="mut" style={{ marginBottom: 4 }}>Topics</div>
            <strong>{form.topics.length > 0 ? form.topics.join(", ") : "Auto-selected"}</strong>
          </div>
          <div>
            <div className="mut" style={{ marginBottom: 4 }}>Skills</div>
            <strong>{form.skills.length > 0 ? form.skills.join(", ") : "Auto-selected"}</strong>
          </div>
          <Button variant="outline" onClick={() => setStep(2)}>Back</Button>
          <Button variant="solid" onClick={handleSubmit} disabled={loading}>{loading ? "Creating..." : "Start Interview"}</Button>
        </div>
        {error && <div className="err" style={{ marginTop: 16 }}>{error}</div>}
      </Card>
    </div>
  );
}