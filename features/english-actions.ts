"use server";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guard";
import { db } from "@/lib/db/client";
import { questionSchema } from "@/lib/english/validation";
import { SAMPLE_SECTIONS, SAMPLE_TITLE } from "@/lib/english/sample";
import { GRACE_SECONDS, orderedQuestions } from "@/lib/english/attempt";

async function requireAdmin() {
  const user = await requireUser("/admin");
  if (user.platformRole !== "ADMIN") notFound();
  return user;
}

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "");

export async function createAssessment(fd: FormData) {
  const user = await requireAdmin();
  const title = str(fd, "title").trim().slice(0, 120);
  if (!title) return;
  const { id } = await db.englishAssessment.create({ data: { title, createdById: user.id } });
  redirect(`/admin/english/${id}`);
}

export async function addQuestion(id: string, fd: FormData) {
  await requireAdmin();
  const parsed = questionSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) redirect(`/admin/english/${id}?error=${encodeURIComponent(parsed.error.issues[0]!.message)}`);
  // Published content is frozen so that past attempts keep the questions they were scored on.
  if (!(await db.englishAssessment.findFirst({ where: { id, status: "DRAFT" } }))) notFound();
  const { taskType, prompt, stimulus, referenceAnswer, prepSeconds, responseSeconds } = parsed.data;
  const limits = { prepSeconds, responseSeconds };
  const section = await db.assessmentSection.upsert({
    where: { assessmentId_taskType: { assessmentId: id, taskType } },
    create: { assessmentId: id, taskType, ...limits },
    update: limits,
  });
  await db.assessmentQuestion.create({
    data: { sectionId: section.id, prompt, stimulus: stimulus || null, referenceAnswer: referenceAnswer || null },
  });
  redirect(`/admin/english/${id}`);
}

export async function deleteQuestion(id: string, questionId: string) {
  await requireAdmin();
  await db.assessmentQuestion.deleteMany({ where: { id: questionId, section: { assessmentId: id, assessment: { status: "DRAFT" } } } });
  revalidatePath(`/admin/english/${id}`);
}

export async function publishAssessment(id: string) {
  await requireAdmin();
  await db.englishAssessment.updateMany({
    where: { id, status: "DRAFT", sections: { some: { questions: { some: {} } } } },
    data: { status: "PUBLISHED" },
  });
  revalidatePath(`/admin/english/${id}`);
}

export async function startAttempt(assessmentId: string, fd: FormData) {
  const user = await requireUser("/profile");
  if (fd.get("consent") !== "on") return;
  const a = await db.englishAssessment.findFirst({
    where: { id: assessmentId, status: "PUBLISHED" },
    include: { sections: { include: { questions: true } } },
  });
  if (!a) notFound();
  const seconds = orderedQuestions(a.sections).reduce((n, s) => n + s.prepSeconds + s.responseSeconds + GRACE_SECONDS, 0);
  await db.voiceConsentLog.create({ data: { userId: user.id, version: "english-1", accepted: true } });
  const { id } = await db.assessmentAttempt.create({
    data: { assessmentId, userId: user.id, expiresAt: new Date(Date.now() + seconds * 1000) },
  });
  redirect(`/english-assessment/attempt/${id}`);
}

export async function retryScoring(attemptId: string) {
  await requireAdmin();
  await db.$transaction([
    db.assessmentResponse.updateMany({ where: { attemptId, evaluatedAt: null, attempt: { status: "FAILED" } }, data: { tries: 0, lockedUntil: null } }),
    db.assessmentAttempt.updateMany({ where: { id: attemptId, status: "FAILED" }, data: { status: "EVALUATING" } }),
  ]);
  revalidatePath("/admin/english/attempts");
}

/** Creates the built-in practice test once, then opens it. */
export async function startSamplePractice() {
  await requireUser("/profile");
  const existing = await db.englishAssessment.findFirst({ where: { title: SAMPLE_TITLE, status: "PUBLISHED" } });
  const a =
    existing ??
    (await db.englishAssessment.create({
      data: {
        title: SAMPLE_TITLE,
        status: "PUBLISHED",
        sections: { create: SAMPLE_SECTIONS.map(({ questions, ...s }) => ({ ...s, taskType: s.taskType as never, questions: { create: questions } })) },
      },
    }));
  redirect(`/english-assessment/take/${a.id}`);
}
