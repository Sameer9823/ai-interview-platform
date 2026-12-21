import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrent } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { attemptQuestions } from "@/lib/english/attempt";
import { TASKS } from "@/lib/english/tasks";
import { Runner } from "@/components/english/runner";

export default async function Page({ params }: { params: Promise<{ attemptId: string }> }) {
  const { record } = await getCurrent();
  if (!record) redirect("/sign-in");
  const { attemptId } = await params;
  const attempt = await db.assessmentAttempt.findFirst({
    where: { id: attemptId, userId: record.id },
    include: { responses: true, assessment: { include: { sections: { include: { questions: true } } } } },
  });
  if (!attempt) notFound();
  const all = attemptQuestions(attempt.questionIds, attempt.assessment.sections);
  const done = new Set(attempt.responses.map((r) => r.questionId));
  const next = all.find((s) => !done.has(s.question.id));
  if (attempt.status !== "IN_PROGRESS" || !next || attempt.expiresAt < new Date()) {
    return (
      <div className="sx">
        <h1>{attempt.status === "SUBMITTED" ? "Assessment submitted" : "This attempt has ended"}</h1>
        <p>Your report appears under Performance reports once scoring finishes.</p>
        <Link className="btn" href="/english-assessment/history">View history</Link>
      </div>
    );
  }
  // The browser gets no question text: prompts arrive only as audio, and expected answers stay on the server.
  const { question: q, taskType } = next;
  return (
    <div className="sx">
      <Runner
        key={q.id}
        attemptId={attempt.id}
        number={done.size + 1}
        total={all.length}
        question={{
          id: q.id,
          shown: taskType === "READING" ? q.prompt : null,
          section: TASKS.find((t) => t.key === taskType)?.name ?? taskType,
          prepSeconds: next.prepSeconds,
          responseSeconds: next.responseSeconds,
        }}
      />
    </div>
  );
}
