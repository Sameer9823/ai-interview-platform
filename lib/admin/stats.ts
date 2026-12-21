import "server-only";
import { db } from "@/lib/db/client";

const DAY = 86_400_000;
const dayKey = (d: Date) => d.toISOString().slice(0, 10);
const dayLabel = (d: Date) => d.toLocaleDateString("en", { day: "numeric", month: "short", timeZone: "UTC" });

/** One entry per UTC day for the last n days, oldest first. */
function lastDays(n: number) {
  const today = new Date(`${dayKey(new Date())}T00:00:00Z`);
  return Array.from({ length: n }, (_, i) => new Date(today.getTime() - (n - 1 - i) * DAY));
}

export async function getAdminStats() {
  const now = Date.now();
  const since7 = new Date(now - 7 * DAY);
  const since14 = new Date(now - 14 * DAY);
  const since30 = new Date(now - 30 * DAY);

  const [users, newUsers, onboarded, interviews, interviews7, byStatus, sessions14, ai, voice, recentUsers] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { createdAt: { gte: since7 } } }),
    db.user.count({ where: { onboardingCompletedAt: { not: null } } }),
    db.mockInterviewSession.count(),
    db.mockInterviewSession.count({ where: { createdAt: { gte: since7 } } }),
    db.mockInterviewSession.groupBy({ by: ["status"], _count: { _all: true } }),
    db.mockInterviewSession.findMany({ where: { createdAt: { gte: since14 } }, select: { createdAt: true }, take: 20000 }),
    db.aIUsageRecord.findMany({
      where: { createdAt: { gte: since30 } },
      select: { userId: true, operation: true, model: true, totalTokens: true, estimatedCostUsd: true, createdAt: true },
      take: 50000,
    }),
    db.voiceUsageRecord.findMany({
      where: { createdAt: { gte: since30 } },
      select: { estimatedCostUsd: true, audioDurationMs: true, createdAt: true },
      take: 50000,
    }),
    db.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, name: true, email: true, careerStage: true, createdAt: true, onboardingCompletedAt: true, platformRole: true, _count: { select: { mockInterviewSessions: true } } },
    }),
  ]);

  const days = lastDays(14);
  const perDay = new Map(days.map((d) => [dayKey(d), { interviews: 0, cost: 0 }]));
  for (const s of sessions14) {
    const b = perDay.get(dayKey(s.createdAt));
    if (b) b.interviews += 1;
  }
  const cost = (n: number | null) => n ?? 0;
  for (const r of ai) {
    const b = perDay.get(dayKey(r.createdAt));
    if (b) b.cost += cost(r.estimatedCostUsd);
  }
  for (const r of voice) {
    const b = perDay.get(dayKey(r.createdAt));
    if (b) b.cost += cost(r.estimatedCostUsd);
  }

  const group = <K extends string>(rows: typeof ai, key: (r: (typeof ai)[number]) => K) => {
    const m = new Map<K, { requests: number; tokens: number; cost: number }>();
    for (const r of rows) {
      const e = m.get(key(r)) ?? { requests: 0, tokens: 0, cost: 0 };
      e.requests += 1;
      e.tokens += r.totalTokens;
      e.cost += cost(r.estimatedCostUsd);
      m.set(key(r), e);
    }
    return [...m.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.cost - a.cost || b.requests - a.requests);
  };

  const topUsersRaw = group(ai, (r) => r.userId).slice(0, 5);
  const topUserRows = topUsersRaw.length
    ? await db.user.findMany({ where: { id: { in: topUsersRaw.map((u) => u.name) } }, select: { id: true, name: true, email: true } })
    : [];
  const topUsers = topUsersRaw.map((u) => {
    const info = topUserRows.find((x) => x.id === u.name);
    return { ...u, name: info?.name ?? "Unknown user", email: info?.email ?? "" };
  });

  const aiCost = ai.reduce((s, r) => s + cost(r.estimatedCostUsd), 0);
  const voiceCost = voice.reduce((s, r) => s + cost(r.estimatedCostUsd), 0);
  const completed = byStatus.find((s) => s.status === "COMPLETED")?._count._all ?? 0;

  return {
    users,
    newUsers,
    onboarded,
    interviews,
    interviews7,
    completed,
    byStatus: byStatus.map((s) => ({ status: s.status as string, count: s._count._all })),
    perDay: days.map((d) => ({ label: dayLabel(d), ...perDay.get(dayKey(d))! })),
    ai: { requests: ai.length, tokens: ai.reduce((s, r) => s + r.totalTokens, 0), cost: aiCost },
    voice: { records: voice.length, minutes: Math.round(voice.reduce((s, r) => s + (r.audioDurationMs ?? 0), 0) / 60000), cost: voiceCost },
    byOperation: group(ai, (r) => r.operation).slice(0, 8),
    byModel: group(ai, (r) => r.model || "unknown").slice(0, 6),
    topUsers,
    recentUsers,
  };
}
