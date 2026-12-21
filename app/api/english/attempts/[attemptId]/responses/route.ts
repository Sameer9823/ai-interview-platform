import { NextResponse } from "next/server";
import { getCurrent } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { attemptQuestions, isLate } from "@/lib/english/attempt";
import { putRecording } from "@/lib/english/storage";

const MAX_BYTES = 20 * 1024 * 1024;
const RETENTION_MS = 90 * 24 * 60 * 60 * 1000;
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request, { params }: { params: Promise<{ attemptId: string }> }) {
  const { session, record } = await getCurrent();
  if (!session || !record) return fail("Unauthorized", 401);
  const { attemptId } = await params;
  const attempt = await db.assessmentAttempt.findFirst({
    where: { id: attemptId, userId: record.id, status: "IN_PROGRESS" },
    include: { responses: true, assessment: { include: { sections: { include: { questions: true } } } } },
  });
  if (!attempt) return fail("Attempt not found or already finished", 404);
  if (attempt.expiresAt < new Date()) {
    await db.assessmentAttempt.update({ where: { id: attemptId }, data: { status: "EXPIRED" } });
    return fail("This attempt has expired", 410);
  }

  const all = attemptQuestions(attempt.questionIds, attempt.assessment.sections);
  const done = new Set(attempt.responses.map((r) => r.questionId));
  const current = all.find((s) => !done.has(s.question.id));
  const fd = await req.formData();
  if (!current || fd.get("questionId") !== current.question.id) return fail("This is not the current question", 409);

  const file = fd.get("audio");
  if (!(file instanceof File) || file.type !== "audio/wav" || file.size > MAX_BYTES) return fail("Invalid recording", 400);

  const since = attempt.responses.reduce((t, r) => (r.submittedAt > t ? r.submittedAt : t), attempt.startedAt);
  // A late answer is recorded as missed: no audio is kept.
  const late = isLate(since, current) || file.size === 0;
  const key = `english/${record.id}/${attemptId}/${current.question.id}`;
  if (!late) {
    try {
      await putRecording(key, await file.arrayBuffer(), file.type);
    } catch (error) {
      console.error(error);
      return fail("Could not save the recording. Try again.", 502);
    }
  }
  await db.assessmentResponse.create({
    data: { attemptId, questionId: current.question.id, ...(late ? {} : { audioKey: key, audioDeleteAt: new Date(Date.now() + RETENTION_MS) }) },
  });
  if (done.size + 1 === all.length) {
    await db.assessmentAttempt.update({ where: { id: attemptId }, data: { status: "SUBMITTED", submittedAt: new Date() } });
  }
  return NextResponse.json({ late });
}
