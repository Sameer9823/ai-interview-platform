import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrent } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { RUBRIC_VERSION, type buildReport } from "@/lib/english/scoring";
import { ScoreBars, ScoreTrend } from "@/components/english/report-charts";
import { EmptyPanel } from "@/components/ui/states";

export const metadata = { title: "Performance reports" };

const label = (t: string) => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase().replaceAll("_", " ");
const day = (d: Date) => d.toLocaleDateString("en", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

export default async function Page({ searchParams }: { searchParams: Promise<{ attempt?: string }> }) {
  const { record } = await getCurrent();
  if (!record) redirect("/sign-in");
  const { attempt: wanted } = await searchParams;
  const reports = await db.assessmentReport.findMany({
    where: { attempt: { userId: record.id } },
    include: { attempt: { include: { assessment: true } } },
    orderBy: { attempt: { startedAt: "desc" } },
    take: 20,
  });
  const report = wanted ? reports.find((r) => r.attemptId === wanted) : reports[0];
  if (!report) {
    return (
      <div className="sx">
        <h1>Performance reports</h1>
        <EmptyPanel icon="chart-line-up" title="No report yet">
          A report appears after your submitted assessment has been scored.
        </EmptyPanel>
      </div>
    );
  }

  const { sections, dimensions } = report.breakdown as unknown as Omit<ReturnType<typeof buildReport>, "overall">;
  const skills = Object.entries(dimensions).flatMap(([name, score]) => (score === null ? [] : [{ name: label(name === "construction" ? "sentence construction" : name), score }]));
  const ranked = [...skills].sort((a, b) => b.score - a.score);
  const strengths = ranked.filter((s) => s.score >= 70).slice(0, 2);
  const weaknesses = ranked.filter((s) => s.score < 70).slice(-2);
  const answers = await db.assessmentResponse.findMany({
    where: { attemptId: report.attemptId },
    include: { question: { include: { section: true } }, evaluations: { where: { rubricVersion: RUBRIC_VERSION } } },
    orderBy: { submittedAt: "asc" },
  });
  const rated = answers.map((a) => ({
    id: a.id,
    task: label(a.question.section.taskType),
    said: (a.transcript as { text?: string } | null)?.text,
    ...(a.evaluations[0]?.evidence as { correction?: string; advice?: string } | undefined),
    score: (a.evaluations[0]?.scores as { total?: number } | undefined)?.total ?? 0,
  }));
  const advice = [...new Set([...rated].sort((a, b) => a.score - b.score).flatMap((a) => a.advice || []))].slice(0, 3);
  // Only attempts at the same assessment are comparable.
  const trend = reports.filter((r) => r.attempt.assessmentId === report.attempt.assessmentId && r.overallScore !== null).reverse();

  return (
    <div className="sx">
      <header className="sx-head">
        <div>
          <h1>{report.attempt.assessment.title}</h1>
          <p>{day(report.attempt.startedAt)}. Practice scores, not yet validated against human raters or any official scale.</p>
        </div>
        <strong style={{ fontSize: "2.5rem" }}>{report.overallScore ?? "–"}/100</strong>
      </header>
      {reports.length > 1 && (
        <nav aria-label="Choose a report">
          {reports.map((r) => (
            <Link key={r.id} className="btn o" aria-current={r.id === report.id ? "page" : undefined} href={`?attempt=${r.attemptId}`}>
              {day(r.attempt.startedAt)}: {r.overallScore}
            </Link>
          ))}
        </nav>
      )}
      <section className="sx-card">
        <h2>Skills</h2>
        <ScoreBars label="Skills" data={skills} />
      </section>
      <section className="sx-card">
        <h2>Sections</h2>
        <ScoreBars label="Sections" data={sections.map((s) => ({ name: label(s.task), score: s.score }))} />
      </section>
      <section className="sx-card">
        <h2>Strengths and weaknesses</h2>
        <p>Strengths: {strengths.map((s) => s.name).join(", ") || "none at 70 or above yet"}</p>
        <p>To work on: {weaknesses.map((s) => s.name).join(", ") || "no skill below 70"}</p>
        {advice.length > 0 && (
          <ul>
            {advice.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        )}
      </section>
      {trend.length > 1 && (
        <section className="sx-card">
          <h2>Your progress on this assessment</h2>
          <ScoreTrend data={trend.map((r) => ({ name: day(r.attempt.startedAt), score: r.overallScore! }))} />
        </section>
      )}
      <section className="sx-card">
        <h2>Your answers</h2>
        {rated.map((a) => (
          <details key={a.id}>
            <summary>
              {a.task}: {a.score}/100
            </summary>
            <p>You said: {a.said || "No speech captured"}</p>
            {a.correction && <p>Corrected: {a.correction}</p>}
          </details>
        ))}
      </section>
    </div>
  );
}
