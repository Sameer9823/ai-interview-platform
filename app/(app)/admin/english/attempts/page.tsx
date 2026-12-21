import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/guard";
import { db } from "@/lib/db/client";
import { retryScoring } from "@/features/english-actions";

export const metadata = { title: "Assessment attempts" };

export default async function Page() {
  if ((await requireUser("/admin")).platformRole !== "ADMIN") notFound();
  const [attempts, costs, unpriced] = await Promise.all([
    db.assessmentAttempt.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { user: { select: { email: true } }, assessment: true, report: true } }),
    db.aIUsageRecord.groupBy({ by: ["operation"], where: { operation: { startsWith: "english:" } }, _count: { _all: true }, _sum: { estimatedCostUsd: true } }),
    db.aIUsageRecord.count({ where: { operation: { startsWith: "english:" }, estimatedCostUsd: null } }),
  ]);
  return (
    <div className="sx">
      <header className="sx-head">
        <h1>Attempts and costs</h1>
      </header>
      <section className="sx-card">
        <h2>Estimated processing cost, all time</h2>
        <ul>
          {costs.map((c) => (
            <li key={c.operation}>
              {c.operation.slice(8)}: {c._count._all} calls, ${(c._sum.estimatedCostUsd ?? 0).toFixed(4)}
            </li>
          ))}
        </ul>
        {unpriced > 0 && <p className="mut">{unpriced} calls have no price rate set and are not in these totals.</p>}
      </section>
      <section className="sx-card">
        <h2>Latest 100 attempts</h2>
        <ul>
          {attempts.map((a) => (
            <li key={a.id}>
              <Link href={`/admin/english/attempts/${a.id}`}>
                {a.user.email}, {a.assessment.title}
              </Link>{" "}
              <span className="mut">
                {a.status.toLowerCase().replaceAll("_", " ")}
                {a.report?.overallScore != null && `, ${a.report.overallScore}/100`}
              </span>
              {a.status === "FAILED" && (
                <form action={retryScoring.bind(null, a.id)}>
                  <button className="btn o">Retry scoring</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
