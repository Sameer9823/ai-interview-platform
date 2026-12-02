"use client";
import React from "react";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Button, Card, Badge, ProgressBar, EmptyState } from "@/components/ui";

interface MockInterviewResultsProps {
  sessionId: string;
}

interface Session {
  id: string;
  mode: string;
  targetRole: string | null;
  status: string;
  startedAt: string;
  submittedAt: string | null;
  score: number | null;
  maxScore: number | null;
  percentage: number | null;
  passed: boolean | null;
  report: {
    id: string;
    overallScore: number | null;
    skillBreakdown: any[];
    summary: string;
    recommendations: any[];
    evaluationCoverage: any;
    limitations: string | null;
  } | null;
  questions: Question[];
  answers: Answer[];
  evaluations: Evaluation[];
}

interface Question {
  id: string;
  sequenceNumber: number;
  turnType: string;
  questionType: string;
  questionText: string;
  topicTags: string[];
  difficulty: string;
}

interface Answer {
  id: string;
  questionId: string;
  answerText: string | null;
  answerCode: string | null;
  programmingLanguage: string | null;
  status: string;
}

interface Evaluation {
  id: string;
  questionId: string;
  answerId: string;
  overallScore: number | null;
  dimensionScores: any[];
  strengths: string[];
  improvements: string[];
  missingConcepts: string[];
  evaluationStatus: string;
  createdAt: string;
}

const MODE_LABELS: Record<string, string> = {
  HR_BEHAVIORAL: "HR & Behavioral",
  TECHNICAL: "Technical",
  CODING: "Coding",
  SYSTEM_DESIGN: "System Design",
  JOB_DESCRIPTION_BASED: "JD-Based",
  MIXED: "Mixed",
  CUSTOM: "Custom",
};

const DIFFICULTY_COLORS: Record<string, string> = {
  BEGINNER: "var(--accent)",
  EASY: "var(--accent)",
  INTERMEDIATE: "var(--hover)",
  MEDIUM: "var(--hover)",
  ADVANCED: "var(--err)",
  HARD: "var(--err)",
  ADAPTIVE: "var(--fg)",
};

export function MockInterviewResultsClient({ sessionId }: MockInterviewResultsProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchResults = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/mock-interviews/${sessionId}`);
        if (!res.ok) {
          if (res.status === 404) throw new Error("Results not found");
          throw new Error("Failed to load results");
        }
        const data = await res.json();
        setSession(data.mockInterview);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load results");
      } finally {
        setLoading(false);
      }
    };
    fetchResults();
  }, [sessionId]);

  const formatTime = (ms: number | null) => {
    if (!ms) return "N/A";
    const s = Math.floor(ms / 1000);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: "var(--space-12)" }}>
        <ProgressBar percent={50} />
      </div>
    );
  }

  if (error) {
    return (
      <Card style={{ padding: "var(--space-6)", textAlign: "center", borderColor: "var(--err)", background: "rgba(248, 113, 113, 0.1)" }}>
        <h2>Unable to Load Results</h2>
        <p className="err">{error}</p>
        <Link href="/mock-interviews" style={{ marginTop: "var(--space-4)", display: "inline-block" }}>
          <Button variant="outline">Back to Dashboard</Button>
        </Link>
      </Card>
    );
  }

  if (!session) return null;

  const report = session.report;
  const timeSpent = session.submittedAt
    ? new Date(session.submittedAt).getTime() - new Date(session.startedAt).getTime()
    : null;

  if (!report) {
    return (
      <Card style={{ padding: "var(--space-6)", textAlign: "center" }}>
        <h2>Results Not Ready</h2>
        <p className="mut" style={{ marginTop: "var(--space-2)" }}>The interview evaluation is still in progress. Please check back shortly.</p>
        <div style={{ marginTop: "var(--space-6)", display: "flex", gap: "var(--space-3)", justifyContent: "center" }}>
          <Button variant="outline" onClick={() => window.location.reload()}>Refresh</Button>
          <Link href="/mock-interviews/history">
            <Button>View History</Button>
          </Link>
        </div>
      </Card>
    );
  }

  const correctCount = session.evaluations.filter(e => e.overallScore !== null && e.overallScore >= 70).length;
  const incorrectCount = session.evaluations.filter(e => e.overallScore !== null && e.overallScore < 70).length;
  const unansweredCount = session.questions.length - session.answers.filter(a => a.status === "SUBMITTED").length;
  const pendingCount = session.questions.filter(q => !session.evaluations.find(e => e.questionId === q.id)).length;

  const overallScore = report.overallScore ?? 0;
  const passed = overallScore >= 70;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "var(--space-6)", flexWrap: "wrap", gap: "var(--space-4)" }}>
        <div>
          <Link href="/mock-interviews" style={{ textDecoration: "none", color: "var(--accent)", marginBottom: "var(--space-2)", display: "inline-block" }}>
            ← Back to Dashboard
          </Link>
          <h1>Interview Results</h1>
          <p className="mut" style={{ marginTop: "var(--space-2)" }}>Completed on {new Date(session.submittedAt || session.startedAt).toLocaleDateString()}</p>
        </div>
        <div style={{ display: "flex", gap: "var(--space-3)" }}>
          <Link href="/mock-interviews/history">
            <Button variant="outline">View All Results</Button>
          </Link>
        </div>
      </div>

      {/* Score card - prominently displayed first */}
      <Card style={{ marginBottom: "var(--space-6)", padding: "var(--space-8)", textAlign: "center", borderColor: passed ? "var(--accent)" : "var(--err)", background: passed ? "var(--accent-muted)" : "rgba(248, 113, 113, 0.1)" }}>
        <div style={{ fontSize: "var(--text-7xl)", fontWeight: 700, color: passed ? "var(--accent)" : "var(--err)", fontFamily: "var(--font-mono)", lineHeight: "var(--leading-tight)" }}>
          {report.overallScore !== null ? `${report.overallScore}%` : "Pending"}
        </div>
        <div style={{ marginTop: "var(--space-3)", fontSize: "var(--text-xl)" }}>
          {report.overallScore !== null ? (
            passed ? (
              <Badge style={{ background: "var(--accent)", color: "var(--accent-fg)", fontSize: "var(--text-base)", padding: "var(--space-2) var(--space-4)" }}>PASSED</Badge>
            ) : (
              <Badge style={{ background: "var(--err)", fontSize: "var(--text-base)", padding: "var(--space-2) var(--space-4)" }}>NEEDS IMPROVEMENT</Badge>
            )
          ) : (
            <Badge style={{ background: "var(--fg)", fontSize: "var(--text-base)", padding: "var(--space-2) var(--space-4)" }}>EVALUATING</Badge>
          )}
        </div>
        <div style={{ marginTop: "var(--space-4)", display: "flex", justifyContent: "center", gap: "var(--space-6)", color: "var(--mut)" }}>
          <div>{session.answers.filter(a => a.status === "SUBMITTED").length} / {session.questions.length} answered</div>
          <div>{formatTime(timeSpent)} spent</div>
        </div>
        <ProgressBar percent={overallScore} style={{ marginTop: "var(--space-4)", height: 12 }} />
      </Card>

      {/* Summary stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "var(--space-3)", marginBottom: "var(--space-6)" }}>
        <Card style={{ padding: "var(--space-4)", textAlign: "center", borderColor: "var(--accent)" }}>
          <div style={{ fontSize: "var(--text-4xl)", fontWeight: 700, color: "var(--accent)", fontFamily: "var(--font-mono)" }}>{session.answers.filter(a => a.status === "SUBMITTED").length}</div>
          <div className="mut">Answered</div>
        </Card>
        <Card style={{ padding: "var(--space-4)", textAlign: "center", borderColor: "var(--err)" }}>
          <div style={{ fontSize: "var(--text-4xl)", fontWeight: 700, color: "var(--err)", fontFamily: "var(--font-mono)" }}>{unansweredCount}</div>
          <div className="mut">Skipped</div>
        </Card>
        <Card style={{ padding: "var(--space-4)", textAlign: "center", borderColor: "var(--err)" }}>
          <div style={{ fontSize: "var(--text-4xl)", fontWeight: 700, color: "var(--err)", fontFamily: "var(--font-mono)" }}>{incorrectCount}</div>
          <div className="mut">Below 70%</div>
        </Card>
        <Card style={{ padding: "var(--space-4)", textAlign: "center", borderColor: "var(--accent)" }}>
          <div style={{ fontSize: "var(--text-4xl)", fontWeight: 700, color: "var(--accent)", fontFamily: "var(--font-mono)" }}>{correctCount}</div>
          <div className="mut">Above 70%</div>
        </Card>
      </div>

      {/* Skill Breakdown */}
      <Card style={{ marginBottom: "var(--space-6)", padding: "var(--space-6)" }}>
        <h3 style={{ marginBottom: "var(--space-4)" }}>Skill Breakdown</h3>
        {report.skillBreakdown.length === 0 ? (
          <EmptyState>No skill breakdown available</EmptyState>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "var(--space-3)" }}>
            {report.skillBreakdown.map((skill: any, i: number) => (
              <Card key={i} style={{ padding: "var(--space-4)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "var(--space-2)", flexWrap: "wrap", gap: "var(--space-2)" }}>
                  <div style={{ display: "flex", gap: "var(--space-2)", alignItems: "center" }}>
                    <strong>{skill.skill}</strong>
                    <Badge style={{ background: skill.category === "Technical" ? "var(--accent)" : skill.category === "Behavioral" ? "var(--fg)" : "var(--accent)", color: skill.category === "Behavioral" ? "var(--bg)" : "var(--accent-fg)" }}>{skill.category}</Badge>
                    <Badge style={{ background: skill.score >= 70 ? "var(--accent)" : skill.score >= 50 ? "var(--hover)" : "var(--err)", color: skill.score >= 70 ? "var(--accent-fg)" : "var(--fg)" }}>
                      {skill.score}%
                    </Badge>
                  </div>
                </div>
                <ProgressBar percent={skill.score} style={{ marginTop: "var(--space-2)" }} />
                {skill.evidence && skill.evidence.length > 0 && (
                  <details style={{ marginTop: "var(--space-2)" }}>
                    <summary style={{ cursor: "pointer", fontSize: "var(--text-sm)", color: "var(--mut)" }}>Evidence</summary>
                    <ul style={{ marginTop: "var(--space-1)", paddingLeft: "var(--space-5)", fontSize: "var(--text-sm)" }}>
                      {skill.evidence.slice(0, 3).map((e: string, i: number) => <li key={i}>{e}</li>)}
                    </ul>
                  </details>
                )}
              </Card>
            ))}
          </div>
        )}
      </Card>

      {/* Recommendations */}
      <Card style={{ marginBottom: "var(--space-6)", padding: "var(--space-6)" }}>
        <h3 style={{ marginBottom: "var(--space-4)" }}>Recommendations</h3>
        {report.recommendations.length === 0 ? (
          <EmptyState>No specific recommendations at this time</EmptyState>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
            {report.recommendations.map((rec: any, i: number) => (
              <Card key={i} style={{ padding: "var(--space-4)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "var(--space-2)" }}>
                  <h4>{rec.title}</h4>
                  <Badge style={{ background: rec.priority === 1 ? "var(--err)" : rec.priority === 2 ? "var(--hover)" : "var(--fg)", color: rec.priority === 1 ? "var(--fg)" : rec.priority === 2 ? "var(--fg)" : "var(--bg)" }}>
                    Priority {rec.priority}
                  </Badge>
                </div>
                <p className="mut" style={{ marginBottom: "var(--space-2)" }}>{rec.description}</p>
                <div style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap" }}>
                  <Badge>{rec.category}</Badge>
                  <Badge>{rec.expectedEffort}</Badge>
                </div>
                {rec.relatedSkills.length > 0 && (
                  <div style={{ marginTop: "var(--space-2)" }}>
                    <strong>Related Skills:</strong> {rec.relatedSkills.join(", ")}
                  </div>
                )}
                {rec.suggestedTasks && rec.suggestedTasks.length > 0 && (
                  <ul style={{ marginTop: "var(--space-2)", paddingLeft: "var(--space-5)", fontSize: "var(--text-sm)" }}>
                    {rec.suggestedTasks.map((t: string, ti: number) => <li key={ti}>{t}</li>)}
                  </ul>
                )}
              </Card>
            ))}
          </div>
        )}
      </Card>

      {/* Question Review */}
      <Card style={{ marginBottom: "var(--space-6)", padding: "var(--space-6)" }}>
        <h3 style={{ marginBottom: "var(--space-4)" }}>Question Review</h3>
        {session.questions.length === 0 ? (
          <EmptyState>No questions in this interview</EmptyState>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
            {session.questions.map((q, i) => {
              const answer = session.answers.find(a => a.questionId === q.id);
              const evaluation = session.evaluations.find(e => e.questionId === q.id);
              return (
                <Card key={q.id} style={{ padding: "var(--space-4)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "var(--space-3)", flexWrap: "wrap", gap: "var(--space-2)" }}>
                    <div style={{ display: "flex", gap: "var(--space-2)", alignItems: "center" }}>
                      <span style={{ fontWeight: 600 }}>Q{i + 1}</span>
                      <Badge style={{ background: DIFFICULTY_COLORS[q.difficulty] || "var(--fg)", color: DIFFICULTY_COLORS[q.difficulty] === "var(--fg)" ? "var(--bg)" : "var(--accent-fg)" }}>{q.difficulty}</Badge>
                      <Badge>{q.questionType}</Badge>
                      <Badge>{q.turnType}</Badge>
                      {evaluation && evaluation.overallScore !== null && (
                        <Badge style={{ background: evaluation.overallScore >= 70 ? "var(--accent)" : "var(--err)", color: evaluation.overallScore >= 70 ? "var(--accent-fg)" : "var(--fg)" }}>
                          {evaluation.overallScore}/100
                        </Badge>
                      )}
                    </div>
                    <div style={{ fontWeight: 600, fontSize: "var(--text-lg)" }}>
                      {evaluation?.overallScore !== null && evaluation?.overallScore !== undefined ? `${evaluation.overallScore}/100` : answer?.status === "SUBMITTED" ? "Submitted" : "Skipped"}
                    </div>
                  </div>
                  <p style={{ marginBottom: "var(--space-3)" }}>{q.questionText}</p>
                  {evaluation && (
                    <div style={{ marginBottom: "var(--space-3)" }}>
                      <strong>Score:</strong> {evaluation.overallScore !== null ? `${evaluation.overallScore}/100` : "N/A"}
                    </div>
                  )}
                  {evaluation && evaluation.strengths && evaluation.strengths.length > 0 && (
                    <div style={{ marginBottom: "var(--space-2)" }}>
                      <strong>Strengths:</strong>
                      <ul style={{ marginTop: "var(--space-1)", paddingLeft: "var(--space-5)" }}>
                        {evaluation.strengths.map((s: any, si: number) => <li key={si}>{s}</li>)}
                      </ul>
                    </div>
                  )}
                  {evaluation && evaluation.improvements && evaluation.improvements.length > 0 && (
                    <div style={{ marginBottom: "var(--space-2)" }}>
                      <strong>Improvements:</strong>
                      <ul style={{ marginTop: "var(--space-1)", paddingLeft: "var(--space-5)" }}>
                        {evaluation.improvements.map((s: any, si: number) => <li key={si}>{s}</li>)}
                      </ul>
                    </div>
                  )}
                  {evaluation && evaluation.missingConcepts && evaluation.missingConcepts.length > 0 && (
                    <div style={{ marginBottom: "var(--space-2)" }}>
                      <strong>Missing Concepts:</strong>
                      <ul style={{ marginTop: "var(--space-1)", paddingLeft: "var(--space-5)" }}>
                        {evaluation.missingConcepts.map((s: any, si: number) => <li key={si}>{s}</li>)}
                      </ul>
                    </div>
                  )}
                  {answer && (
                    <details style={{ marginTop: "var(--space-3)" }}>
                      <summary style={{ cursor: "pointer", fontWeight: 500 }}>Your Answer</summary>
                      <pre style={{ marginTop: "var(--space-2)", padding: "var(--space-3)", background: "var(--fill)", borderRadius: "var(--radius-md)", whiteSpace: "pre-wrap", fontFamily: "var(--font-body)", fontSize: "var(--text-sm)" }}>
                        {answer.answerCode || answer.answerText}
                      </pre>
                    </details>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </Card>

      <div style={{ display: "flex", gap: "var(--space-3)", justifyContent: "center", marginTop: "var(--space-6)" }}>
        <Link href={`/mock-interviews/${session.id}`}>
          <Button variant="outline">Retake Interview</Button>
        </Link>
        <Link href="/mock-interviews/history">
          <Button>View All Results</Button>
        </Link>
      </div>
    </div>
  );
}