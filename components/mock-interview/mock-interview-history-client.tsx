"use client";
import React from "react";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Button, Card, Badge, ProgressBar, EmptyState } from "@/components/ui";

interface MockInterviewHistoryProps {
  userId: string;
}

interface Session {
  id: string;
  mode: string;
  targetRole: string | null;
  careerLevel: string | null;
  difficulty: string;
  interviewStyle: string;
  timeLimitMinutes: number;
  questionCount: number;
  status: string;
  startedAt: string | null;
  completedAt: string | null;
  score: number | null;
  maxScore: number | null;
  percentage: number | null;
  passed: boolean | null;
  report: {
    overallScore: number | null;
    generatedAt: string;
  } | null;
  createdAt: string;
  _count: { questions: number; answers: number; evaluations: number };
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

const STATUS_LABELS: Record<string, string> = {
  COMPLETED: "Completed",
  EVALUATING: "Evaluating",
  EXPIRED: "Expired",
  IN_PROGRESS: "In Progress",
  READY: "Ready",
  DRAFT: "Draft",
  CANCELLED: "Cancelled",
};

const STATUS_COLORS: Record<string, string> = {
  COMPLETED: "var(--fg)",
  EVALUATING: "var(--fg)",
  EXPIRED: "var(--mut)",
  IN_PROGRESS: "var(--accent)",
  READY: "var(--fg)",
  DRAFT: "var(--mut)",
  CANCELLED: "var(--mut)",
};

const DIFFICULTY_COLORS: Record<string, string> = {
  EASY: "var(--accent)",
  BEGINNER: "var(--accent)",
  MEDIUM: "var(--hover)",
  INTERMEDIATE: "var(--hover)",
  HARD: "var(--err)",
  ADVANCED: "var(--err)",
  ADAPTIVE: "var(--fg)",
};

const formatTime = (ms: number | null) => {
  if (!ms) return "N/A";
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

export function MockInterviewHistoryClient({ userId }: MockInterviewHistoryProps) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 0 });
  const [filterStatus, setFilterStatus] = useState<string>("");

  const fetchSessions = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      page: String(pagination.page),
      pageSize: String(pagination.pageSize),
      ...(filterStatus && { status: filterStatus }),
    });
    try {
      const res = await fetch(`/api/mock-interviews/history?${params}`);
      if (!res.ok) throw new Error("Failed to load history");
      const data = await res.json();
      setSessions(data.sessions);
      setPagination(p => ({ ...p, total: data.pagination.total, totalPages: data.pagination.totalPages }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load history");
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.pageSize, filterStatus]);

  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  if (loading && sessions.length === 0) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: "var(--space-12)" }}>
        <ProgressBar percent={50} />
      </div>
    );
  }

  return (
    <div>
      <Card style={{ marginBottom: "var(--space-6)", padding: "var(--space-4)" }}>
        <div style={{ display: "flex", gap: "var(--space-4)", alignItems: "center", flexWrap: "wrap" }}>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            style={{ minWidth: "180px", padding: "var(--space-1) var(--space-2)", borderRadius: "var(--radius-md)", border: "1px solid var(--line)", background: "var(--bg)", color: "var(--fg)", font: "inherit", minHeight: "var(--touch-target)" }}
          >
            <option value="">All Statuses</option>
            <option value="COMPLETED">Completed</option>
            <option value="EVALUATING">Evaluating</option>
            <option value="EXPIRED">Expired</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="READY">Ready</option>
            <option value="DRAFT">Draft</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <span className="mut">Showing {sessions.length} of {pagination.total} interviews</span>
        </div>
      </Card>

      {error && (
        <Card style={{ marginBottom: "var(--space-4)", padding: "var(--space-4)", borderColor: "var(--err)", background: "rgba(248, 113, 113, 0.1)" }}>
          <div className="err">{error}</div>
        </Card>
      )}

      {sessions.length === 0 ? (
        <EmptyState style={{ padding: "48px 24px", textAlign: "center" }}>
          <h3>No interview sessions yet</h3>
          <p className="mut" style={{ marginTop: "8px" }}>Start your first mock interview from the <Link href="/mock-interviews/new">interview dashboard</Link>.</p>
        </EmptyState>
      ) : (
        <>
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
            {sessions.map((attempt) => {
              const timeSpent = attempt.completedAt && attempt.startedAt
                ? new Date(attempt.completedAt).getTime() - new Date(attempt.startedAt).getTime()
                : null;
              const hasScore = attempt.report?.overallScore !== null && attempt.report?.overallScore !== undefined;
              const passed = hasScore && (attempt.report?.overallScore ?? 0) >= 70;
              const statusColor = attempt.status === "COMPLETED" 
                ? (passed ? "var(--accent)" : "var(--err)") 
                : attempt.status === "IN_PROGRESS" 
                  ? "var(--accent)" 
                  : STATUS_COLORS[attempt.status] || "var(--mut)";
              const statusLabel = attempt.status === "COMPLETED" && hasScore
                ? (passed ? "Passed" : "Failed")
                : STATUS_LABELS[attempt.status] || attempt.status;

              return (
                <Card key={attempt.id} style={{ display: "flex", flexDirection: "column" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "var(--space-3)", flexWrap: "wrap", gap: "var(--space-3)" }}>
                    <div style={{ flex: 1, minWidth: "200px" }}>
                      <Link href={`/mock-interviews/${attempt.id}`} style={{ textDecoration: "none", color: "var(--accent)" }}>
                        <h3 style={{ marginBottom: "var(--space-1)" }}>{MODE_LABELS[attempt.mode] || attempt.mode}</h3>
                      </Link>
                      <div style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap", alignItems: "center" }}>
                        <Badge>{MODE_LABELS[attempt.mode] || attempt.mode}</Badge>
                        <Badge style={{ background: DIFFICULTY_COLORS[attempt.difficulty] || "var(--fg)", color: DIFFICULTY_COLORS[attempt.difficulty] === "var(--fg)" ? "var(--bg)" : "var(--accent-fg)" }}>{attempt.difficulty}</Badge>
                        {hasScore && (
                          <span style={{ fontWeight: 600, color: passed ? "var(--accent)" : "var(--err)", fontFamily: "var(--font-mono)" }}>
                            {attempt.report!.overallScore}%
                          </span>
                        )}
                      </div>
                    </div>
                    <div style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <div className="mut" style={{ marginBottom: "var(--space-1)" }}>
                        {attempt.startedAt && new Date(attempt.startedAt).toLocaleDateString()} at {attempt.startedAt && new Date(attempt.startedAt).toLocaleTimeString()}
                      </div>
                      {timeSpent && <div className="mut">Duration: {formatTime(timeSpent)}</div>}
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "var(--space-4)", paddingTop: "var(--space-3)", borderTop: "1px solid var(--line)" }}>
                    <div>
                      <div className="mut" style={{ marginBottom: "var(--space-1)" }}>Score</div>
                      <div style={{ fontWeight: 600, fontFamily: "var(--font-mono)", color: hasScore ? (passed ? "var(--accent)" : "var(--err)") : "var(--mut)" }}>
                        {hasScore ? `${attempt.report!.overallScore}%` : "—"}
                      </div>
                    </div>
                    <div>
                      <div className="mut" style={{ marginBottom: "var(--space-1)" }}>Duration</div>
                      <div>{timeSpent ? formatTime(timeSpent) : "—"}</div>
                    </div>
                    <div>
                      <div className="mut" style={{ marginBottom: "var(--space-1)" }}>Questions</div>
                      <div className="tabular">{attempt._count?.answers || 0} / {attempt._count?.questions || 0}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "var(--space-2)", marginTop: "var(--space-3)", paddingTop: "var(--space-3)", borderTop: "1px solid var(--line)" }}>
                    <Link href={`/mock-interviews/${attempt.id}`}>
                      <Button variant="outline" small>View Details</Button>
                    </Link>
                    {attempt.status === "IN_PROGRESS" && (
                      <Link href={`/mock-interviews/${attempt.id}`}>
                        <Button className="primary" small>Continue</Button>
                      </Link>
                    )}
                    {attempt.status === "EVALUATING" && (
                      <Button variant="outline" small onClick={() => window.location.reload()}>Refresh</Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>

          {pagination.totalPages > 1 && (
            <div style={{ display: "flex", justifyContent: "center", gap: "var(--space-2)", marginTop: "var(--space-6)" }}>
              <Button variant="outline" disabled={pagination.page === 1} onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}>Previous</Button>
              <span style={{ display: "flex", alignItems: "center", padding: "0 var(--space-4)" }}>Page {pagination.page} of {pagination.totalPages}</span>
              <Button variant="outline" disabled={pagination.page === pagination.totalPages} onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}>Next</Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}