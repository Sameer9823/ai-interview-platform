import "server-only";
import { db } from "@/lib/db/client";
import type { Run } from "@/components/mock-interview/run-list";

export type DashRun = Run & { minutes: number | null };

export interface DashboardData {
  total: number;
  completed: number;
  avgScore: number | null;
  practiceMinutes: number;
  /** Scores of the newest reports, oldest first. */
  trend: { label: string; value: number }[];
  /** Lowest scoring skills across the newest reports. */
  weakSkills: { skill: string; score: number }[];
  recent: DashRun[];
  open: DashRun | null;
}

const MAX_SESSION_MIN = 180;
const minutesBetween = (start: Date | null, end: Date | null) =>
  start && end ? Math.max(0, Math.min(MAX_SESSION_MIN, Math.round((end.getTime() - start.getTime()) / 60000))) : null;

type SessionRow = {
  id: string;
  mode: string;
  targetRole: string | null;
  status: string;
  difficulty: string | null;
  durationMinutes: number | null;
  createdAt: Date;
  startedAt: Date | null;
  completedAt: Date | null;
  report: { overallScore: number | null } | null;
  _count: { questions: number; answers: number };
};

const toRun = (s: SessionRow): DashRun => ({
  id: s.id,
  mode: s.mode,
  targetRole: s.targetRole,
  status: s.status,
  difficulty: s.difficulty,
  durationMinutes: s.durationMinutes,
  createdAt: s.createdAt.toISOString(),
  score: s.report?.overallScore ?? null,
  questionsAnswered: s._count.answers,
  totalQuestions: s._count.questions,
  minutes: minutesBetween(s.startedAt, s.completedAt),
});

const sessionInclude = {
  report: { select: { overallScore: true } },
  _count: { select: { questions: true, answers: true } },
} as const;

export async function getDashboardData(userId: string): Promise<DashboardData> {
  const [total, completed, avg, timed, reports, recent, open] = await Promise.all([
    db.mockInterviewSession.count({ where: { userId } }),
    db.mockInterviewSession.count({ where: { userId, status: "COMPLETED" } }),
    db.mockInterviewReport.aggregate({ where: { userId, overallScore: { not: null } }, _avg: { overallScore: true } }),
    db.mockInterviewSession.findMany({
      where: { userId, status: "COMPLETED", startedAt: { not: null }, completedAt: { not: null } },
      select: { startedAt: true, completedAt: true },
      take: 500,
    }),
    db.mockInterviewReport.findMany({
      where: { userId, overallScore: { not: null } },
      orderBy: { generatedAt: "desc" },
      take: 12,
      select: { overallScore: true, generatedAt: true, skillBreakdown: true },
    }),
    db.mockInterviewSession.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 6, include: sessionInclude }),
    db.mockInterviewSession.findFirst({
      where: { userId, status: { in: ["READY", "IN_PROGRESS"] } },
      orderBy: { updatedAt: "desc" },
      include: sessionInclude,
    }),
  ]);

  const skills = new Map<string, number[]>();
  for (const r of reports) {
    if (!Array.isArray(r.skillBreakdown)) continue;
    for (const entry of r.skillBreakdown as unknown[]) {
      const e = entry as { skill?: unknown; score?: unknown };
      if (typeof e?.skill === "string" && typeof e?.score === "number") skills.set(e.skill, [...(skills.get(e.skill) ?? []), e.score]);
    }
  }
  const weakSkills = [...skills.entries()]
    .map(([skill, scores]) => ({ skill, score: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) }))
    .sort((a, b) => a.score - b.score)
    .slice(0, 4);

  return {
    total,
    completed,
    avgScore: avg._avg.overallScore === null ? null : Math.round(avg._avg.overallScore),
    practiceMinutes: timed.reduce((sum, s) => sum + (minutesBetween(s.startedAt, s.completedAt) ?? 0), 0),
    trend: [...reports].reverse().map((r) => ({
      label: r.generatedAt.toLocaleDateString("en", { day: "numeric", month: "short" }),
      value: r.overallScore as number,
    })),
    weakSkills,
    recent: (recent as SessionRow[]).map(toRun),
    open: open ? toRun(open as SessionRow) : null,
  };
}
