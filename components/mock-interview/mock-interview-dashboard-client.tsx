"use client";
import React from "react";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Button, Card, Badge, EmptyState, ProgressBar } from "@/components/ui";

interface MockInterview {
  id: string;
  mode: string;
  targetRole: string | null;
  careerLevel: string | null;
  difficulty: string;
  questionCount: number;
  durationMinutes: number;
  status: string;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  report: { overallScore: number | null; generatedAt: string } | null;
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
  DRAFT: "Draft",
  READY: "Ready",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
};

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "var(--mut)",
  READY: "var(--fg)",
  IN_PROGRESS: "var(--accent)",
  COMPLETED: "var(--fg)",
  CANCELLED: "var(--mut)",
  EXPIRED: "var(--err)",
};

const DIFFICULTY_COLORS: Record<string, string> = {
  EASY: "var(--accent)",
  MEDIUM: "var(--hover)",
  HARD: "var(--err)",
  ADAPTIVE: "var(--fg)",
};

interface MockInterviewDashboardProps {
  initialData: {
    userId: string;
    careerStage?: string | null;
  };
}

export function MockInterviewDashboardClient({ initialData }: { initialData: { userId: string; careerStage?: string | null } }) {
  const [sessions, setSessions] = useState<MockInterview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({ status: "", mode: "" });

  const fetchSessions = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      page: String(pagination.page),
      pageSize: String(pagination.pageSize),
      ...(filters.status && { status: filters.status }),
      ...(filters.mode && { mode: filters.mode }),
    });
    try {
      const res = await fetch(`/api/mock-interviews/history?${params}`);
      if (!res.ok) throw new Error("Failed to load interviews");
      const data = await res.json();
      setSessions(data.sessions);
      setPagination(p => ({ ...p, total: data.pagination.total, totalPages: data.pagination.totalPages }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.pageSize, filters]);

  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  const formatDate = (dateStr: string | null) => dateStr ? new Date(dateStr).toLocaleDateString() : "—";
  const formatTime = (mins: number) => mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`;

  if (loading && sessions.length === 0) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: "var(--space-12)" }}>
        <ProgressBar percent={50} />
      </div>
    );
  }

  const inProgress = sessions.find(s => s.status === "IN_PROGRESS");
  const latestCompleted = sessions.find(s => s.status === "COMPLETED" && s.report?.overallScore !== null);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "var(--space-6)", flexWrap: "wrap", gap: "var(--space-4)" }}>
        <div>
          <h1>Mock Interviews</h1>
          <p className="mut" style={{ marginTop: "var(--space-2)" }}>Practice realistic interviews with AI-powered follow-ups and detailed feedback.</p>
        </div>
        <Link href="/mock-interviews/new">
          <Button className="primary">New Mock Interview</Button>
        </Link>
      </div>

      {/* Resume in-progress */}
      {inProgress && (
        <Card style={{ marginBottom: "var(--space-6)", borderColor: "var(--accent)", background: "var(--accent-muted)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "var(--space-3)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
              <span className="badge vr-live" style={{ background: "var(--accent)", color: "var(--accent-fg)", borderColor: "var(--accent)" }}>In Progress</span>
              <div>
                <h3 style={{ margin: 0 }}>{MODE_LABELS[inProgress.mode] || inProgress.mode}</h3>
                <p className="sm mut" style={{ margin: "var(--space-1) 0 0" }}>{inProgress.targetRole || "No target role"} · {inProgress._count?.answers || 0} / {inProgress._count?.questions || 0} answered</p>
              </div>
            </div>
            <Link href={`/mock-interviews/${inProgress.id}`}>
              <Button className="primary">Continue Interview</Button>
            </Link>
          </div>
        </Card>
      )}

      {/* Latest result */}
      {latestCompleted && !inProgress && (
        <Card style={{ marginBottom: "var(--space-6)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "var(--space-3)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
              <div style={{ width: "56px", height: "56px", borderRadius: "50%", background: "var(--fill)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span className="tabular" style={{ fontSize: "var(--text-2xl)", fontWeight: 700, color: latestCompleted.report!.overallScore! >= 70 ? "var(--accent)" : "var(--err)" }}>
                  {latestCompleted.report!.overallScore}%
                </span>
              </div>
              <div>
                <h3 style={{ margin: 0 }}>{MODE_LABELS[latestCompleted.mode] || latestCompleted.mode}</h3>
                <p className="sm mut" style={{ margin: "var(--space-1) 0 0" }}>Completed {formatDate(latestCompleted.completedAt)} · {latestCompleted._count?.answers || 0} / {latestCompleted._count?.questions || 0} answered</p>
              </div>
            </div>
            <Link href={`/mock-interviews/${latestCompleted.id}/results`}>
              <Button>View Results</Button>
            </Link>
          </div>
        </Card>
      )}

      {error && (
        <Card style={{ marginBottom: "var(--space-4)", borderColor: "var(--err)", background: "rgba(248, 113, 113, 0.1)" }}>
          <div className="err">{error}</div>
        </Card>
      )}

      {sessions.length === 0 ? (
        <EmptyState style={{ padding: "48px 24px", textAlign: "center" }}>
          <h3>No mock interviews yet</h3>
          <p className="mut" style={{ marginTop: "8px" }}>Create your first mock interview to start practicing.</p>
          <Link href="/mock-interviews/new" style={{ marginTop: "16px", display: "inline-block" }}>
            <Button className="primary">Create Your First Interview</Button>
          </Link>
        </EmptyState>
      ) : (
        <React.Fragment>
          <Card style={{ marginBottom: "var(--space-6)", padding: "var(--space-4)" }}>
            <div style={{ display: "flex", gap: "var(--space-4)", alignItems: "center", flexWrap: "wrap" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", fontWeight: 500 }}>Status:
                <select
                  value={filters.status}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setFilters(f => ({ ...f, status: e.target.value, page: 1 }))}
                  style={{ minWidth: "150px", padding: "var(--space-1) var(--space-2)", borderRadius: "var(--radius-md)", border: "1px solid var(--line)", background: "var(--bg)", color: "var(--fg)", font: "inherit", minHeight: "var(--touch-target)" }}
                >
                  <option value="">All Status</option>
                  <option value="DRAFT">Draft</option>
                  <option value="READY">Ready</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                  <option value="EXPIRED">Expired</option>
                </select>
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", fontWeight: 500 }}>Mode:
                <select
                  value={filters.mode}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setFilters(f => ({ ...f, mode: e.target.value, page: 1 }))}
                  style={{ minWidth: "200px", padding: "var(--space-1) var(--space-2)", borderRadius: "var(--radius-md)", border: "1px solid var(--line)", background: "var(--bg)", color: "var(--fg)", font: "inherit", minHeight: "var(--touch-target)" }}
                >
                  <option value="">All Types</option>
                  <option value="HR_BEHAVIORAL">HR & Behavioral</option>
                  <option value="TECHNICAL">Technical</option>
                  <option value="CODING">Coding</option>
                  <option value="SYSTEM_DESIGN">System Design</option>
                  <option value="JOB_DESCRIPTION_BASED">JD-Based</option>
                  <option value="MIXED">Mixed</option>
                  <option value="CUSTOM">Custom</option>
                </select>
              </label>
              <span className="mut">Showing {sessions.length} of {pagination.total} interviews</span>
            </div>
          </Card>

          <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
            {sessions.map((s) => (
              <Card key={s.id} style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "var(--space-3)", flexWrap: "wrap", gap: "var(--space-3)" }}>
                  <div style={{ flex: 1, minWidth: "200px" }}>
                    <h3 style={{ marginBottom: "var(--space-1)" }}>Mock Interview #{s.id.slice(0, 8)}</h3>
                    <div style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap", alignItems: "center", marginTop: "var(--space-1)" }}>
                      <Badge>{MODE_LABELS[s.mode] || s.mode}</Badge>
                      <Badge style={{ background: DIFFICULTY_COLORS[s.difficulty] || "var(--fg)", color: DIFFICULTY_COLORS[s.difficulty] === "var(--fg)" ? "var(--bg)" : "var(--fg)" }}>{s.difficulty}</Badge>
                      {s.targetRole && <span className="mut">→ {s.targetRole}</span>}
                      {s.careerLevel && <span className="mut">({s.careerLevel})</span>}
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "var(--space-1)" }}>
                    <Badge style={{ background: STATUS_COLORS[s.status] || "var(--mut)", color: STATUS_COLORS[s.status] === "var(--mut)" || STATUS_COLORS[s.status] === "var(--fg)" ? "var(--bg)" : "var(--fg)" }}>
                      {STATUS_LABELS[s.status] || s.status}
                    </Badge>
                    <div className="mut" style={{ fontSize: "var(--text-sm)" }}>Created {new Date(s.createdAt).toLocaleDateString()}</div>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "var(--space-4)", paddingTop: "var(--space-3)", borderTop: "1px solid var(--line)" }}>
                  <div>
                    <div className="mut" style={{ marginBottom: "var(--space-1)" }}>Questions</div>
                    <div style={{ fontWeight: 600 }}>{s._count?.answers || 0} / {s._count?.questions || 0}</div>
                  </div>
                  <div>
                    <div className="mut" style={{ marginBottom: "var(--space-1)" }}>Duration</div>
                    <div>{s.durationMinutes ? `${s.durationMinutes} min` : "—"}</div>
                  </div>
                  <div>
                    <div className="mut" style={{ marginBottom: "var(--space-1)" }}>Score</div>
                    <div style={{ fontWeight: 600, color: s.report?.overallScore !== null && s.report?.overallScore !== undefined && s.report.overallScore >= 70 ? "var(--accent)" : s.report?.overallScore !== null && s.report?.overallScore !== undefined ? "var(--err)" : "var(--mut)" }}>
                      {s.report?.overallScore !== null && s.report?.overallScore !== undefined ? `${s.report.overallScore}%` : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="mut" style={{ marginBottom: "var(--space-1)" }}>Status</div>
                    <div>{s.completedAt ? "Completed" : s.startedAt ? "In Progress" : s.status === "READY" ? "Ready to Start" : s.status}</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "var(--space-2)", marginTop: "var(--space-3)", paddingTop: "var(--space-3)", borderTop: "1px solid var(--line)" }}>
                  <Link href={`/mock-interviews/${s.id}`}>
                    <Button variant="outline" style={{ flex: 1 }}>{s.status === "IN_PROGRESS" ? "Continue" : s.status === "COMPLETED" ? "View Results" : "View Details"}</Button>
                  </Link>
                  {s.status === "IN_PROGRESS" && (
                    <Link href={`/mock-interviews/${s.id}`}>
                      <Button className="primary" style={{ flex: 1 }}>Continue Interview</Button>
                    </Link>
                  )}
                  {s.status === "COMPLETED" && (
                    <Link href={`/mock-interviews/${s.id}/results`}>
                      <Button variant="outline" style={{ flex: 1 }}>View Report</Button>
                    </Link>
                  )}
                </div>
              </Card>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div style={{ display: "flex", justifyContent: "center", gap: "var(--space-2)", marginTop: "var(--space-6)" }}>
              <Button variant="outline" disabled={pagination.page === 1} onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}>Previous</Button>
              <span style={{ display: "flex", alignItems: "center", padding: "0 var(--space-4)" }}>Page {pagination.page} of {pagination.totalPages}</span>
              <Button variant="outline" disabled={pagination.page === pagination.totalPages} onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}>Next</Button>
            </div>
          )}
        </React.Fragment>
      )}
    </div>
  );
}