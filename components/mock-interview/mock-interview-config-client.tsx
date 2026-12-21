"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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
    label: { javascript: "JavaScript", typescript: "TypeScript", python: "Python", java: "Java", cpp: "C++", go: "Go", rust: "Rust" }[
      v
    ] as string,
  })),
];

const TOPICS = [
  "Data structures",
  "Algorithms",
  "System design",
  "Databases",
  "API design",
  "Testing",
  "Security",
  "Performance",
  "Frontend",
  "Backend",
  "DevOps",
  "ML and AI",
];
const SKILLS = [
  "JavaScript",
  "TypeScript",
  "React",
  "Node.js",
  "Python",
  "SQL",
  "AWS",
  "Docker",
  "Kubernetes",
  "GraphQL",
  "REST API",
  "Microservices",
];

function SelectField({
  id,
  label,
  children,
  ...rest
}: { id: string; label: string; children: React.ReactNode } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} name={id} {...rest}>
        {children}
      </select>
    </div>
  );
}

function Tags({
  options,
  value,
  onChange,
  legend,
}: {
  options: string[];
  value: string[];
  onChange: (v: string[]) => void;
  legend: string;
}) {
  return (
    <fieldset style={{ border: 0, margin: 0, padding: 0, minInlineSize: 0 }}>
      <legend className="rep-label">{legend}</legend>
      <div className="tags">
        {options.map((t) => (
          <label className="tagpick" key={t}>
            <input
              type="checkbox"
              checked={value.includes(t)}
              onChange={(e) => onChange(e.target.checked ? [...value, t] : value.filter((v) => v !== t))}
            />
            {t}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const STEPS = ["Role and experience", "Interview type", "Difficulty and length", "Review and start"] as const;

export function MockInterviewConfigClient() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roleError, setRoleError] = useState<string | undefined>();
  const [length, setLength] = useState("standard");
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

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
  const difficultyLabel = DIFFICULTIES.find((d) => d.value === form.difficulty)?.label ?? "";
  const languageLabel = LANGUAGES.find((l) => l.value === form.language)?.label ?? "";
  const levelLabel = LEVELS.find((l) => l.value === form.careerLevel)?.label ?? "Not specified";

  // Move focus to the step heading after Next or Back, so keyboard and screen reader users land in the right place.
  useEffect(() => {
    if (moved.current) heading.current?.focus();
    moved.current = true;
  }, [step]);

  const goTo = (n: number) => {
    if (n > 0 && !form.targetRole.trim()) {
      setRoleError("Enter the role you are interviewing for.");
      setStep(0);
      return;
    }
    setStep(n);
  };

  const create = async () => {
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
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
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

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < STEPS.length - 1) goTo(step + 1);
    else void create();
  };

  const review: [string, string, number][] = [
    ["Role", form.targetRole.trim() || "Not set", 0],
    ["Experience level", levelLabel, 0],
    ["Job description", form.jobDescription.trim() ? "Added" : "None", 0],
    ["Interview type", modeLabel, 1],
    ["Focus", [...form.topics, ...form.skills].join(", ") || "No focus chosen", 1],
    ["Length", chosen.description, 2],
    ["Difficulty", difficultyLabel, 2],
    ["Language", languageLabel, 2],
  ];

  return (
    <form className="wz" onSubmit={submit} noValidate>
      <ol className="wz-steps" aria-label="Progress">
        {STEPS.map((label, i) => (
          <li key={label} data-state={i < step ? "done" : i === step ? "current" : "todo"} aria-current={i === step ? "step" : undefined}>
            <span className="n" aria-hidden="true">
              {i < step ? <Icon name="check-circle" size={16} /> : i + 1}
            </span>
            <span>{label}</span>
          </li>
        ))}
      </ol>

      <div className="wz-layout">
        <div className="sx-card wz-main">
          {step === 0 && (
            <>
              <div>
                <h2 ref={heading} tabIndex={-1}>
                  What are you interviewing for?
                </h2>
                <p className="wz-lede">Step 1 of 4. The role shapes every question.</p>
              </div>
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
                <SelectField
                  id="careerLevel"
                  label="Experience level"
                  value={form.careerLevel}
                  onChange={(e) => setForm((f) => ({ ...f, careerLevel: e.target.value }))}
                >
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
                rows={5}
                maxLength={10000}
                value={form.jobDescription}
                onChange={(e) => setForm((f) => ({ ...f, jobDescription: e.target.value }))}
              />
            </>
          )}

          {step === 1 && (
            <>
              <div>
                <h2 ref={heading} tabIndex={-1} id="s-round">
                  Pick a round
                </h2>
                <p className="wz-lede">Step 2 of 4. Choose the kind of interview you want to practice.</p>
              </div>
              <div className="pick-grid" role="radiogroup" aria-labelledby="s-round">
                {MODES.map((m) => (
                  <label className="pick" key={m.value}>
                    <input
                      type="radio"
                      name="mode"
                      value={m.value}
                      checked={form.mode === m.value}
                      onChange={() => setForm((f) => ({ ...f, mode: m.value }))}
                    />
                    <Icon name={m.icon} size={24} className="ico" />
                    <strong>{m.label}</strong>
                    <small>{m.description}</small>
                  </label>
                ))}
              </div>
              <div className="cfg-fields">
                <SelectField
                  id="codingLanguage"
                  label="Coding language"
                  value={form.codingLanguage}
                  onChange={(e) => setForm((f) => ({ ...f, codingLanguage: e.target.value }))}
                >
                  {CODING_LANGUAGES.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </SelectField>
              </div>
              <Tags
                legend="Focus topics (optional)"
                options={TOPICS}
                value={form.topics}
                onChange={(topics) => setForm((f) => ({ ...f, topics }))}
              />
              <Tags
                legend="Focus skills (optional)"
                options={SKILLS}
                value={form.skills}
                onChange={(skills) => setForm((f) => ({ ...f, skills }))}
              />
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <h2 ref={heading} tabIndex={-1}>
                  How long and how hard?
                </h2>
                <p className="wz-lede">Step 3 of 4. Set the pace, the language and how the interviewer behaves.</p>
              </div>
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
                    <input
                      type="radio"
                      name="difficulty"
                      value={d.value}
                      checked={form.difficulty === d.value}
                      onChange={() => setForm((f) => ({ ...f, difficulty: d.value as typeof f.difficulty }))}
                    />
                    <strong>{d.label}</strong>
                    <small>{d.description}</small>
                  </label>
                ))}
              </div>
              <div className="cfg-fields">
                <SelectField
                  id="language"
                  label="Interview language"
                  value={form.language}
                  onChange={(e) => setForm((f) => ({ ...f, language: e.target.value }))}
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </SelectField>
                <SelectField
                  id="interviewStyle"
                  label="Interviewer style"
                  value={form.interviewStyle}
                  onChange={(e) => setForm((f) => ({ ...f, interviewStyle: e.target.value as typeof f.interviewStyle }))}
                >
                  <option value="SUPPORTIVE">Supportive</option>
                  <option value="STANDARD">Standard</option>
                  <option value="CHALLENGING">Challenging</option>
                </SelectField>
                <SelectField
                  id="feedbackMode"
                  label="Feedback"
                  value={form.feedbackMode}
                  onChange={(e) => setForm((f) => ({ ...f, feedbackMode: e.target.value as typeof f.feedbackMode }))}
                >
                  <option value="AT_END">At the end</option>
                  <option value="AFTER_EACH">After each answer</option>
                </SelectField>
                <SelectField
                  id="voiceProvider"
                  label="Voice engine"
                  value={form.voiceProvider}
                  onChange={(e) => setForm((f) => ({ ...f, voiceProvider: e.target.value }))}
                >
                  {VOICE_PROVIDERS.map((v) => (
                    <option key={v.value} value={v.value}>
                      {v.label}
                    </option>
                  ))}
                </SelectField>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div>
                <h2 ref={heading} tabIndex={-1}>
                  Review and start
                </h2>
                <p className="wz-lede">Step 4 of 4. Check everything, then create your interview.</p>
              </div>
              <dl className="wz-review">
                {review.map(([label, value, target]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>
                      {value}{" "}
                      <button type="button" className="back-link" onClick={() => goTo(target)} aria-label={`Edit ${label}`}>
                        Edit
                      </button>
                    </dd>
                  </div>
                ))}
              </dl>
              {error && <InlineError title="The interview was not created">{error}</InlineError>}
            </>
          )}
        </div>

        <aside className="sx-card wz-summary" aria-label="Interview summary">
          <h2>Summary</h2>
          <dl>
            <div>
              <dt>Role</dt>
              <dd>{form.targetRole.trim() || "Not set yet"}</dd>
            </div>
            <div>
              <dt>Type</dt>
              <dd>{modeLabel}</dd>
            </div>
            <div>
              <dt>Length</dt>
              <dd>{chosen.description}</dd>
            </div>
            <div>
              <dt>Difficulty</dt>
              <dd>{difficultyLabel}</dd>
            </div>
            <div>
              <dt>Language</dt>
              <dd>{languageLabel}</dd>
            </div>
          </dl>
        </aside>
      </div>

      <div className="wz-foot">
        {step > 0 ? (
          <button type="button" className="btn o" onClick={() => goTo(step - 1)} disabled={loading}>
            <Icon name="arrow-left" size={20} />
            Back
          </button>
        ) : (
          <span />
        )}
        {step < STEPS.length - 1 ? (
          <button key="next" type="submit" className="btn lg">
            Next
            <Icon name="arrow-right" size={20} />
          </button>
        ) : (
          <button key="start" type="submit" className="btn lg" disabled={loading}>
            {loading ? "Creating your interview" : "Create interview"}
            {!loading && <Icon name="arrow-right" size={20} />}
          </button>
        )}
      </div>
    </form>
  );
}
