import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrent } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { EmptyPanel } from "@/components/ui/states";

export const metadata = { title: "Assessment history" };

export default async function Page() {
  const { record } = await getCurrent();
  if (!record) redirect("/sign-in");
  const attempts = await db.assessmentAttempt.findMany({ where: { userId: record.id }, orderBy: { createdAt: "desc" }, include: { assessment: true, report: true }, take: 100 });
  return (
    <div className="sx">
      <header className="sx-head">
        <h1>Assessment history</h1>
      </header>
      {attempts.length ? (
        <ul>
          {attempts.map((a) => (
            <li key={a.id}>
              <Link href={a.report ? `/english-assessment/reports?attempt=${a.id}` : `/english-assessment/attempt/${a.id}`}>{a.assessment.title}</Link>{" "}
              <span className="mut">
                {a.startedAt.toLocaleDateString("en", { dateStyle: "medium" })}, {a.taskType ? `practice (${a.taskType.toLowerCase().replaceAll("_", " ")}), ` : ""}{a.status.toLowerCase().replaceAll("_", " ")}
                {a.report?.overallScore != null && `, practice score ${a.report.overallScore}/100`}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyPanel icon="clock" title="No attempts yet">Your assessments will be listed here.</EmptyPanel>
      )}
    </div>
  );
}
