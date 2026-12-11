"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon, type IconName } from "@/components/ui/icons";
import { TextAreaField, TextField } from "@/components/ui";
import { InlineError } from "@/components/ui/states";

const MODES: { value: string; label: string; description: string; icon: IconName }[] = [
  { value: "HR_BEHAVIORAL", label: "HR and behavioral", description: "Situational and teamwork questions", icon: "chats" },
  { value: "TECHNICAL", label: "Technical", description: "Concepts and hands on knowledge", icon: "code" },
  { value: "CODING", label: "Coding", description: "Algorithms, talked through", icon: "list-checks" },
  { value: "SYSTEM_DESIGN", label: "System design", description: "Architecture and trade offs", icon: "tree-structure" },
  { value: "MIXED", label: "Mixed", description: "A balanced round of everything", icon: "briefcase" },
  { value: "CUSTOM", label: "Custom", description: "You choose the focus and topics", icon: "target" },
];

const LENGTHS = [
  { id: "quick", label: "Quick", description: "15 minutes, 5 questions", durationMinutes: 15, questionCount: 5 },
  { id: "standard", label: "Standard", description: "30 minutes, 10 questions", durationMinutes: 30, questionCount: 10 },
  { id: "deep", label: "Deep dive", description: "60 minutes, 15 questions", durationMinutes: 60, questionCount: 15 },
];

const DIFFICULTIES = [
  { value: "EASY", label: "Easy", description: "Warm up" },
  { value: "MEDIUM", label: "Medium", description: "Typical round" },
  { value: "HARD", label: "Hard", description: "Tough panel" },
  { value: "ADAPTIVE", label: "Adaptive", description: "Follows your answers" },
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
  { value: "BROWSER_NATIVE", label: "Browser voice" },
  { value: "OPENAI", label: "OpenAI" },
  { value: "ELEVENLABS", label: "ElevenLabs" },
  { value: "AZURE", label: "Azure" },
  { value: "GOOGLE_CLOUD", label: "Google Cloud" },
];

const LEVELS = [
  { value: "", label: "Not specified" },
  { value: "BEGINNER", label: "Beginner (0 to 2 years)" },
  { value: "INTERMEDIATE", label: "Intermediate (2 to 5 years)" },
  { value: "ADVANCED", label: "Advanced (5+ years)" },
];

const CODING_LANGUAGES = [
  { value: "", label: "Choose for me" },
  ...["javascript", "typescript", "python", "java", "cpp", "go", "rust"].map((v) => ({
    value: v,
    label: { javascript: "JavaScript", typescript: "TypeScript", python: "Python", java: "Java", cpp: "C++", go: "Go", rust: "Rust" }[v] as string,
  })),
];

const TOPICS = ["Data structures", "Algorithms", "System design", "Databases", "API design", "Testing", "Security", "Performance", "Frontend", "Backend", "DevOps", "ML and AI"];
const SKILLS = ["JavaScript", "TypeScript", "React", "Node.js", "Python", "SQL", "AWS", "Docker", "Kubernetes", "GraphQL", "REST API", "Microservices"];

function SelectField({ id, label, children, ...rest }: { id: string; label: string; children: React.ReactNode } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} name={id} {...rest}>
        {children}
      </select>
    </div>
  );
}

function Tags({ options, value, onChange, legend }: { options: string[]; value: string[]; onChange: (v: string[]) => void; legend: string }) {
  return (
    <fieldset style={{ border: 0, margin: 0, padding: 0, minInlineSize: 0 }}>
      <legend className="rep-label">{legend}</legend>
      <div className="tags">
        {options.map((t) => (
          <label className="tagpick" key={t}>
            <input type="checkbox" checked={value.includes(t)} onChange={(e) => onChange(e.target.checked ? [...value, t] : value.filter((v) => v !== t))} />
            {t}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function MockInterviewConfigClient() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roleError, setRoleError] = useState<string | undefined>();
  const [length, setLength] = useState("standard");

  const [form, setForm] = useState({
    mode: "MIXED",
    targetRole: "",
    careerLevel: "",
    jobDescription: "",
    topics: [] as string[],
    skills: [] as string[],
    codingLanguage: "",
    feedbackMode: "AT_END" as "AFTER_EACH" | "AT_END",
    interviewStyle: "STANDARD" as "SUPPORTIVE" | "STANDARD" | "CHALLENGING",
    difficulty: "MEDIUM" as "EASY" | "MEDIUM" | "HARD" | "ADAPTIVE",
    language: "en-US",
    voiceProvider: "BROWSER_NATIVE",
  });
  const chosen = LENGTHS.find((l) => l.id === length) ?? LENGTHS[1]!;
  const modeLabel = MODES.find((m) => m.value === form.mode)?.label ?? "";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.targetRole.trim()) {
      setRoleError("Enter the role you are interviewing for.");
      document.getElementById("targetRole")?.focus();
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/mock-interviews/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          targetRole: form.targetRole.trim(),
          durationMinutes: chosen.durationMinutes,
          questionCount: chosen.questionCount,
          careerLevel: form.careerLevel || undefined,
          codingLanguage: form.codingLanguage || undefined,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "" }));
        throw new Error(err.error || "We could not create the interview.");
      }
      const { mockInterview } = await res.json();
      router.push(`/mock-interviews/${mockInterview.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "We could not create the interview.");
      setLoading(false);
    }
  };

  return (
    <form className="cfg" onSubmit={submit} noValidate>
      <section className="cfg-sec" aria-labelledby="s-role">
        <h2 id="s-role">What are you interviewing for?</h2>
        <div className="cfg-fields">
          <TextField
            id="targetRole"
            label="Target role"
            placeholder="Senior backend engineer"
            value={form.targetRole}
            error={roleError}
            required
            autoComplete="off"
            onChange={(e) => {
              setForm((f) => ({ ...f, targetRole: e.target.value }));
              if (roleError) setRoleError(undefined);
            }}
          />
          <SelectField id="careerLevel" label="Experience level" value={form.careerLevel} onChange={(e) => setForm((f) => ({ ...f, careerLevel: e.target.value }))}>
            {LEVELS.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </SelectField>
        </div>
        <TextAreaField
          id="jobDescription"
          label="Job description (optional)"
          hint="Paste it and the questions will follow the posting."
          rows={4}
          maxLength={10000}
          value={form.jobDescription}
          onChange={(e) => setForm((f) => ({ ...f, jobDescription: e.target.value }))}
        />
      </section>

      <section className="cfg-sec" aria-labelledby="s-round">
        <h2 id="s-round">Pick a round</h2>
        <div className="pick-grid" role="radiogroup" aria-labelledby="s-round">
          {MODES.map((m) => (
            <label className="pick" key={m.value}>
              <input type="radio" name="mode" value={m.value} checked={form.mode === m.value} onChange={() => setForm((f) => ({ ...f, mode: m.value }))} />
              <Icon name={m.icon} size={24} className="ico" />
              <strong>{m.label}</strong>
              <small>{m.description}</small>
            </label>
          ))}
        </div>
      </section>

      <section className="cfg-sec" aria-labelledby="s-length">
        <h2 id="s-length">How long and how hard?</h2>
        <div className="pick-grid" role="radiogroup" aria-label="Length">
          {LENGTHS.map((l) => (
            <label className="pick" key={l.id}>
              <input type="radio" name="length" value={l.id} checked={length === l.id} onChange={() => setLength(l.id)} />
              <strong>{l.label}</strong>
              <small>{l.description}</small>
            </label>
          ))}
        </div>
        <div className="pick-grid tight" role="radiogroup" aria-label="Difficulty">
          {DIFFICULTIES.map((d) => (
            <label className="pick" key={d.value}>
              <input type="radio" name="difficulty" value={d.value} checked={form.difficulty === d.value} onChange={() => setForm((f) => ({ ...f, difficulty: d.value as typeof f.difficulty }))} />
              <strong>{d.label}</strong>
              <small>{d.description}</small>
            </label>
          ))}
        </div>
        <div className="cfg-fields">
          <SelectField id="language" label="Interview language" value={form.language} onChange={(e) => setForm((f) => ({ ...f, language: e.target.value }))}>
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </SelectField>
        </div>
      </section>

      <details className="cfg-more">
        <summary>
          More options
          <Icon name="caret-down" size={20} />
        </summary>
        <div>
          <div className="cfg-fields">
            <SelectField id="interviewStyle" label="Interviewer style" value={form.interviewStyle} onChange={(e) => setForm((f) => ({ ...f, interviewStyle: e.target.value as typeof f.interviewStyle }))}>
              <option value="SUPPORTIVE">Supportive</option>
              <option value="STANDARD">Standard</option>
              <option value="CHALLENGING">Challenging</option>
            </SelectField>
            <SelectField id="feedbackMode" label="Feedback" value={form.feedbackMode} onChange={(e) => setForm((f) => ({ ...f, feedbackMode: e.target.value as typeof f.feedbackMode }))}>
              <option value="AT_END">At the end</option>
              <option value="AFTER_EACH">After each answer</option>
            </SelectField>
            <SelectField id="voiceProvider" label="Voice engine" value={form.voiceProvider} onChange={(e) => setForm((f) => ({ ...f, voiceProvider: e.target.value }))}>
              {VOICE_PROVIDERS.map((v) => (
                <option key={v.value} value={v.value}>
                  {v.label}
                </option>
              ))}
            </SelectField>
            <SelectField id="codingLanguage" label="Coding language" value={form.codingLanguage} onChange={(e) => setForm((f) => ({ ...f, codingLanguage: e.target.value }))}>
              {CODING_LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </SelectField>
          </div>
          <Tags legend="Focus topics" options={TOPICS} value={form.topics} onChange={(topics) => setForm((f) => ({ ...f, topics }))} />
          <Tags legend="Focus skills" options={SKILLS} value={form.skills} onChange={(skills) => setForm((f) => ({ ...f, skills }))} />
        </div>
      </details>

      {error && (
        <InlineError title="The interview was not created">{error}</InlineError>
      )}

      <div className="cfg-foot">
        <p>
          {modeLabel}, {chosen.description}
        </p>
        <button type="submit" className="btn lg" disabled={loading}>
          {loading ? "Creating your interview" : "Create interview"}
          {!loading && <Icon name="arrow-right" size={20} />}
        </button>
      </div>
    </form>
  );
}
