import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/guard";
import { db } from "@/lib/db/client";

export const metadata = { title: "Review attempt" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if ((await requireUser("/admin")).platformRole !== "ADMIN") notFound();
  const { id } = await params;
  const responses = await db.assessmentResponse.findMany({
    where: { attemptId: id },
    include: { question: true, evaluations: true },
    orderBy: { submittedAt: "asc" },
  });
  return (
    <div className="sx">
      <header className="sx-head">
        <h1>Review attempt</h1>
      </header>
      {!responses.length && <p>No answers were submitted.</p>}
      {responses.map((r) => (
        <section key={r.id} className="sx-card">
          <h2>{r.question.prompt}</h2>
          <p>Transcript: {(r.transcript as { text?: string } | null)?.text || "none"}</p>
          {r.lastError && <p role="alert">Last error: {r.lastError}</p>}
          {r.evaluations.map((e) => (
            <details key={e.id}>
              <summary>{e.rubricVersion}</summary>
              <pre style={{ overflowX: "auto" }}>{JSON.stringify({ scores: e.scores, evidence: e.evidence }, null, 2)}</pre>
            </details>
          ))}
        </section>
      ))}
    </div>
  );
}
