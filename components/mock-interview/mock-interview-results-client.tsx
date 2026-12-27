"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { EmptyPanel, InlineError, ListSkeleton } from "@/components/ui/states";
import { MODE_LABELS } from "./labels";
import { fmtDate } from "./run-list";
import { BarChart } from "@/components/ui/charts";

interface Skill {
  skill: string;
  category?: string;
  score: number;
  evidence?: string[];
}
interface Recommendation {
  title: string;
  description: string;
  priority: number;
  category?: string;
  expectedEffort?: string;
  relatedSkills?: string[];
  suggestedTasks?: string[];
}
interface Session {
  id: string;
  mode: string;
  targetRole: string | null;
  status: string;
  startedAt: string | null;
  submittedAt: string | null;
  percentage: number | null;
  passed: boolean | null;
  report: {
    overallScore: number | null;
    skillBreakdown: Skill[];
    summary: string;
    recommendations: Recommendation[];
    limitations: string | null;
  } | null;
  questions: { id: string; sequenceNumber: number; questionText: string }[];
  answers: { id: string; questionId: string; answerText: string | null; answerCode: string | null; programmingLanguage: string | null; status: string }[];
  evaluations: {
    questionId: string;
    overallScore: number | null;
    strengths: string[];
    improvements: string[];
    missingConcepts: string[];
  }[];
}

const tone = (n: number) => (n >= 70 ? "good" : n >= 50 ? "warn" : "bad");
const toneVar = (n: number) => (n >= 70 ? "var(--good)" : n >= 50 ? "var(--warn)" : "var(--err)");
const PRIORITY: Record<number, [string, string]> = { 1: ["High priority", "bad"], 2: ["Medium priority", "warn"] };

function ScoreRing({ value }: { value: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="ring" role="img" aria-label={`Overall score ${Math.round(v)} out of 100`}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle className="track" cx="60" cy="60" r={r} />
        <circle className="val" cx="60" cy="60" r={r} style={{ "--c": c, "--off": c * (1 - v / 100), "--ring": toneVar(v) } as React.CSSProperties} />
      </svg>
      <div className="ring-num" aria-hidden="true">
        {Math.round(v)}
        <small>out of 100</small>
      </div>
    </div>
  );
}

function duration(a: string | null, b: string | null) {
  if (!a || !b) return null;
  const mins = Math.max(1, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000));
  return mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins} min`;
}

export function MockInterviewResultsClient({ sessionId }: { sessionId: string }) {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    fetch(`/api/mock-interviews/${sessionId}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(res.status === 404 ? "We could not find this interview." : "We could not load these results.");
        return res.json();
      })
      .then((data) => alive && setSession(data.mockInterview as Session))
      .catch((e) => alive && setError(e instanceof Error ? e.message : "We could not load these results."));
    return () => {
      alive = false;
    };
  }, [sessionId, attempt]);

  const load = () => {
    setError(null);
    setSession(null);
    setAttempt((a) => a + 1);
  };

  if (error)
    return (
      <InlineError title={error} onRetry={load}>
        <Link href="/mock-interviews">Back to your interviews</Link>
      </InlineError>
    );
  if (!session)
    return (
      <div style={{ display: "grid", gap: 24 }}>
        <span className="skel" style={{ height: 208, borderRadius: 16 }} />
        <ListSkeleton rows={3} height={96} />
      </div>
    );

  const { report } = session;
  const score = report?.overallScore ?? session.percentage;
  const answered = session.answers.filter((a) => a.status === "SUBMITTED").length;
  const spent = duration(session.startedAt, session.submittedAt);

  // Opens every question so it is part of the printout, then lets the browser save it as a PDF.
  const downloadPdf = () => {
    document.querySelectorAll<HTMLDetailsElement>("details.rep-q").forEach((d) => (d.open = true));
    window.print();
  };

  const header = (
    <header className="page-head">
      <div>
        <Link className="back-link" href="/mock-interviews/history">
          <Icon name="arrow-left" size={16} />
          All interviews
        </Link>
        <h1>Interview results</h1>
        <p>
          {session.targetRole || "Practice interview"} · {MODE_LABELS[session.mode] ?? session.mode}
          {session.startedAt ? ` · ${fmtDate(session.startedAt)}` : ""}
        </p>
      </div>
      {report && score !== null && (
        <div className="sx-actions no-print">
          <button type="button" className="btn o" onClick={downloadPdf}>
            <Icon name="download-simple" size={20} />
            Download PDF report
          </button>
        </div>
      )}
    </header>
  );

  if (!report || score === null)
    return (
      <>
        {header}
        <EmptyPanel
          icon="clock"
          title={session.status === "COMPLETED" ? "The scorecard is not ready" : "This interview is not finished"}
          action={
            session.status === "COMPLETED" ? (
              <button type="button" className="btn o" onClick={load}>
                Check again
              </button>
            ) : (
              <Link className="btn" href={`/mock-interviews/${session.id}`}>
                Go to the interview
              </Link>
            )
          }
        >
          {session.status === "COMPLETED"
            ? "Scoring can take a moment after you finish. Check again shortly."
            : "Finish the interview to see your score, your strengths and what to practice next."}
        </EmptyPanel>
      </>
    );

  const answerFor = (qid: string) => session.answers.find((a) => a.questionId === qid);
  const evalFor = (qid: string) => session.evaluations.find((e) => e.questionId === qid);
  const perQuestion = session.questions
    .map((q) => ({ label: `Q${q.sequenceNumber}`, value: Math.round(evalFor(q.id)?.overallScore ?? -1) }))
    .filter((p) => p.value >= 0);
  const topFew = (pick: (e: Session["evaluations"][number]) => string[]) =>
    [...new Set(session.evaluations.flatMap(pick).map((t) => t.trim()).filter(Boolean))].slice(0, 4);
  const strengths = topFew((e) => e.strengths);
  const weaknesses = topFew((e) => e.improvements);

  return (
    <>
      {header}

      <section className="rep-hero" aria-labelledby="hero-title">
        <ScoreRing value={score} />
        <div>
          <h2 id="hero-title">
            {session.passed === true ? "You passed this round" : session.passed === false ? "Not there yet, and here is why" : "Your overall score"}
          </h2>
          {report.summary && <p>{report.summary}</p>}
          <div className="rep-facts">
            <span>
              <b>{answered}</b> of {session.questions.length} answered
            </span>
            {spent && (
              <span>
                <b>{spent}</b> spent
              </span>
            )}
          </div>
        </div>
      </section>

      {report.limitations && (
        <div className="callout" data-tone="info" role="note">
          <Icon name="warning-circle" size={20} className="ico" />
          <p>{report.limitations}</p>
        </div>
      )}

      {perQuestion.length > 1 && (
        <section className="rep-card" aria-labelledby="perq-title">
          <h2 id="perq-title">Score by question</h2>
          <BarChart bars={perQuestion} ariaLabel={`Score for each question: ${perQuestion.map((p) => `${p.label} ${p.value}`).join(", ")}`} />
        </section>
      )}

      {(strengths.length > 0 || weaknesses.length > 0) && (
        <section className="rep-card" aria-labelledby="sw-title">
          <h2 id="sw-title">Strengths and weaknesses</h2>
          <div className="sx-sw">
            <div>
              <h3>What went well</h3>
              {strengths.length === 0 ? <p className="mut">No strengths were recorded.</p> : <ul className="sx-list">{strengths.map((t) => <li key={t}>{t}</li>)}</ul>}
            </div>
            <div>
              <h3>What to work on</h3>
              {weaknesses.length === 0 ? <p className="mut">Nothing was flagged.</p> : <ul className="sx-list">{weaknesses.map((t) => <li key={t}>{t}</li>)}</ul>}
            </div>
          </div>
        </section>
      )}

      <section className="rep-card" aria-labelledby="skills-title">
        <h2 id="skills-title">Skills</h2>
        {report.skillBreakdown.length === 0 ? (
          <p className="mut">There was not enough to score individual skills in this interview.</p>
        ) : (
          report.skillBreakdown.map((s, i) => (
            <div className="rep-skill" key={i}>
              <div className="rep-skill-head">
                <span>
                  <b style={{ fontWeight: 600 }}>{s.skill}</b> {s.category && <span className="chip">{s.category}</span>}
                </span>
                <b>{Math.round(s.score)}%</b>
              </div>
              <div className="meter" role="img" aria-label={`${s.skill}: ${Math.round(s.score)} percent`}>
                <i style={{ width: `${Math.max(2, Math.min(100, s.score))}%` }} />
              </div>
              {s.evidence && s.evidence.length > 0 && (
                <details>
                  <summary className="mut" style={{ cursor: "pointer", fontSize: 14, lineHeight: "20px" }}>
                    Evidence
                  </summary>
                  <ul className="rep-list" style={{ marginTop: 8 }}>
                    {s.evidence.slice(0, 3).map((e, k) => (
                      <li key={k}>{e}</li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          ))
        )}
      </section>

      <section className="rep-card" aria-labelledby="next-title">
        <h2 id="next-title">What to practice next</h2>
        {report.recommendations.length === 0 ? (
          <p className="mut">No specific recommendations this time.</p>
        ) : (
          report.recommendations.map((rec, i) => {
            const [label, t] = PRIORITY[rec.priority] ?? ["Lower priority", "info"];
            return (
              <article key={i} className="rep-q-body" style={{ padding: 0 }}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <h3 style={{ fontSize: 16, lineHeight: "24px" }}>{rec.title}</h3>
                  <span className="chip" data-tone={t}>
                    {label}
                  </span>
                  {rec.category && <span className="chip">{rec.category}</span>}
                  {rec.expectedEffort && <span className="chip">{rec.expectedEffort}</span>}
                </div>
                <p className="mut">{rec.description}</p>
                {rec.suggestedTasks && rec.suggestedTasks.length > 0 && (
                  <ul className="rep-list">
                    {rec.suggestedTasks.map((t2, k) => (
                      <li key={k}>{t2}</li>
                    ))}
                  </ul>
                )}
              </article>
            );
          })
        )}
      </section>

      <section aria-labelledby="review-title" style={{ display: "grid", gap: 12 }}>
        <h2 id="review-title" style={{ fontSize: 20, lineHeight: "28px" }}>
          Question by question
        </h2>
        {session.questions.map((q) => {
          const a = answerFor(q.id);
          const ev = evalFor(q.id);
          const skipped = !a || a.status === "SKIPPED";
          const text = a?.answerCode || a?.answerText || "";
          return (
            <details className="rep-q" key={q.id}>
              <summary>
                <span>
                  <span className="mut">Question {q.sequenceNumber}. </span>
                  {q.questionText}
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {skipped ? <span className="chip">Skipped</span> : ev?.overallScore != null && <span className="chip" data-tone={tone(ev.overallScore)}>{Math.round(ev.overallScore)}/100</span>}
                  <Icon name="caret-down" size={20} />
                </span>
              </summary>
              <div className="rep-q-body">
                {text && (
                  <div>
                    <p className="rep-label">Your answer</p>
                    <div className="rep-quote">{text}</div>
                  </div>
                )}
                {ev && (
                  <div className="rep-cols">
                    {ev.strengths.length > 0 && (
                      <div>
                        <p className="rep-label">Strengths</p>
                        <ul className="rep-list">
                          {ev.strengths.map((s, k) => (
                            <li key={k}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {ev.improvements.length > 0 && (
                      <div>
                        <p className="rep-label">To improve</p>
                        <ul className="rep-list">
                          {ev.improvements.map((s, k) => (
                            <li key={k}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {ev.missingConcepts.length > 0 && (
                      <div>
                        <p className="rep-label">Missing concepts</p>
                        <ul className="rep-list">
                          {ev.missingConcepts.map((s, k) => (
                            <li key={k}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
                {!text && !ev && <p className="mut">Nothing was recorded for this question.</p>}
              </div>
            </details>
          );
        })}
      </section>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Link className="btn lg" href="/mock-interviews/new">
          <Icon name="plus" size={20} />
          Start another interview
        </Link>
        <Link className="btn o lg" href="/mock-interviews/history">
          View history
        </Link>
      </div>
    </>
  );
}
