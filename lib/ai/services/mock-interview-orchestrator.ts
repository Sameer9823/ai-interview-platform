import "server-only";
import { Prisma, type MockInterviewMode, type MockInterviewStatus } from "@prisma/client";
import { db as prisma } from "@/lib/db/client";
import { generateMockInterviewPlan } from "./mock-interview-context";
import {
  generateMockInterviewQuestion,
  generateFollowUpQuestion,
  generateHint,
  buildFallbackQuestion,
} from "./mock-interview-question-generator";
import { evaluateMockInterviewAnswer, evaluateCodingAnswer, evaluateSQLAnswer } from "./mock-interview-evaluation";
import { generateMockInterviewReport, buildDeterministicReport } from "./mock-interview-report";
import { checkUsageLimit, recordUsage } from "./usage-manager";
import { AiServiceError } from "@/lib/ai/errors";
import { normalizeTimezone } from "./timezone";

const QUESTION_TYPE_MAP: Record<string, string> = {
  CONCEPTUAL: "SHORT_ANSWER",
  TECHNICAL: "SHORT_ANSWER",
  CODING: "CODING",
  BEHAVIORAL: "BEHAVIORAL",
  DESIGN: "SYSTEM_DESIGN",
  SYSTEM_DESIGN: "SYSTEM_DESIGN",
  SQL: "SQL",
  SCENARIO: "SCENARIO",
  COMMUNICATION: "COMMUNICATION",
  MULTIPLE_CHOICE: "MULTIPLE_CHOICE",
  SINGLE_ANSWER: "SINGLE_ANSWER",
  SHORT_ANSWER: "SHORT_ANSWER",
  LONG_ANSWER: "LONG_ANSWER",
};
const DIFFICULTY_MAP: Record<string, string> = {
  EASY: "BEGINNER",
  MEDIUM: "INTERMEDIATE",
  HARD: "ADVANCED",
  ADAPTIVE: "INTERMEDIATE",
  BEGINNER: "BEGINNER",
  INTERMEDIATE: "INTERMEDIATE",
  ADVANCED: "ADVANCED",
};
const normalizeQuestionType = (value: string) => QUESTION_TYPE_MAP[value] || "SHORT_ANSWER";
const normalizeDifficulty = (value: string) => DIFFICULTY_MAP[value] || "INTERMEDIATE";

export interface CreateMockInterviewInput {
  userId: string;
  mode: string;
  targetRole?: string;
  careerLevel?: string;
  companyId?: string;
  resumeVersionId?: string;
  jobDescription?: string;
  durationMinutes: number;
  questionCount: number;
  topics: string[];
  skills: string[];
  codingLanguage?: string;
  feedbackMode: string;
  interviewStyle: string;
  difficulty: string;
  timezone?: string;
}

export async function createMockInterview(input: CreateMockInterviewInput) {
  const createLimit = await checkUsageLimit("mock_interview_create");
  if (!createLimit.allowed) throw new Error(createLimit.reason || "Daily limit reached");

  const plan = await generateMockInterviewPlan({
    userId: input.userId,
    mode: input.mode,
    targetRole: input.targetRole,
    careerLevel: input.careerLevel,
    companyId: input.companyId,
    resumeVersionId: input.resumeVersionId,
    jobDescription: input.jobDescription,
    durationMinutes: input.durationMinutes,
    questionCount: input.questionCount,
    topics: input.topics,
    skills: input.skills,
    codingLanguage: input.codingLanguage,
    difficulty: input.difficulty,
    interviewStyle: input.interviewStyle,
    feedbackMode: input.feedbackMode,
  });

  const session = await prisma.mockInterviewSession.create({
    data: {
      userId: input.userId,
      mode: input.mode as any,
      targetRole: input.targetRole,
      careerLevel: input.careerLevel as any,
      jobDescriptionSnapshot: input.jobDescription ? { text: input.jobDescription } : undefined,
      contextSnapshot: {
        userId: input.userId,
        mode: input.mode,
        targetRole: input.targetRole,
        careerLevel: input.careerLevel,
        companyId: input.companyId,
        resumeVersionId: input.resumeVersionId,
        topics: input.topics,
        skills: input.skills,
      },
      configuration: {
        mode: input.mode,
        targetRole: input.targetRole,
        careerLevel: input.careerLevel,
        companyId: input.companyId,
        resumeVersionId: input.resumeVersionId,
        jobDescription: input.jobDescription,
        durationMinutes: input.durationMinutes,
        questionCount: input.questionCount,
        topics: input.topics,
        skills: input.skills,
        codingLanguage: input.codingLanguage,
        feedbackMode: input.feedbackMode,
        interviewStyle: input.interviewStyle,
        difficulty: input.difficulty,
      },
      interviewPlan: plan as any,
      status: "READY",
      difficulty: input.difficulty as any,
      questionCount: input.questionCount,
      durationMinutes: input.durationMinutes,
      timezone: normalizeTimezone(input.timezone),
      topics: input.topics,
      skills: input.skills,
      codingLanguage: input.codingLanguage,
      feedbackMode: input.feedbackMode as any,
      interviewStyle: input.interviewStyle as any,
    },
  });

  const plannedQuestions = plan.topics.flatMap((topic: any) =>
    (topic.initialQuestions || []).map((q: any) => ({
      questionText: q.questionText,
      questionType: q.type,
      topicTags: q.topicTags || [topic.topic],
      expectedFocus: q.expectedFocus,
    })),
  );
  const questionRows = Array.from({ length: input.questionCount }, (_, i) => {
    const planned = plannedQuestions[i];
    if (planned) {
      return {
        sessionId: session.id,
        sequenceNumber: i + 1,
        turnType: "QUESTION" as const,
        questionType: normalizeQuestionType(planned.questionType) as any,
        questionText: planned.questionText,
        topicTags: planned.topicTags,
        difficulty: normalizeDifficulty(input.difficulty) as any,
        sourceType: "AI_GENERATED" as const,
        evaluationRubric: [
          { name: "Correctness", description: "Technical accuracy", weight: 0.5 },
          { name: "Depth", description: "Depth of explanation", weight: 0.3 },
          { name: "Clarity", description: "Clear communication", weight: 0.2 },
        ],
        expectedAnswerMetadata: { expectedFocus: planned.expectedFocus },
      };
    }
    const fallback = buildFallbackQuestion(
      input.topics[i % Math.max(1, input.topics.length)] || input.targetRole || "Software Engineering",
      i,
      input.questionCount,
      input.mode,
      input.difficulty,
      input.targetRole || "Software Engineer",
      input.codingLanguage,
    );
    return {
      sessionId: session.id,
      sequenceNumber: i + 1,
      turnType: "QUESTION" as const,
      questionType: normalizeQuestionType(fallback.questionType) as any,
      questionText: fallback.questionText,
      topicTags: fallback.topicTags,
      difficulty: normalizeDifficulty(input.difficulty) as any,
      sourceType: "AI_GENERATED" as const,
      evaluationRubric: fallback.evaluationRubric,
      expectedAnswerMetadata: fallback.expectedAnswerMetadata as any,
    };
  });
  await prisma.mockInterviewQuestion.createMany({ data: questionRows });

  await recordUsage({
    operation: "mock_interview_create",
    model: "unknown",
    inputTokens: 0,
    outputTokens: 0,
  });

  return session;
}

export async function startMockInterview(sessionId: string, userId: string) {
  const session = await prisma.mockInterviewSession.findFirst({
    where: { id: sessionId, userId },
    include: { questions: true },
  });

  if (!session) throw new Error("Session not found");
  if (session.status !== "READY" && session.status !== "DRAFT") {
    throw new Error(`Cannot start session in status: ${session.status}`);
  }

  // expiresAt is an absolute instant (stored UTC); the timezone only affects display.
  const expiresAt = new Date(Date.now() + (session.durationMinutes || 30) * 60 * 1000 + 5 * 60 * 1000);

  const updated = await prisma.mockInterviewSession.update({
    where: { id: sessionId },
    data: {
      status: "IN_PROGRESS",
      startedAt: new Date(),
      expiresAt,
      timezone: session.timezone ?? normalizeTimezone(undefined),
    },
  });

  return updated;
}

export async function getMockInterviewSession(sessionId: string, userId: string) {
  const session = await prisma.mockInterviewSession.findFirst({
    where: { id: sessionId, userId },
    include: {
      questions: { orderBy: { sequenceNumber: "asc" } },
      answers: { orderBy: { submittedAt: "asc" } },
      evaluations: true,
      report: true,
      voiceSession: true,
    },
  });
  return session;
}

export async function submitMockInterviewAnswer(
  sessionId: string,
  userId: string,
  questionId: string,
  answerText: string,
  answerCode?: string,
  programmingLanguage?: string,
  idempotencyKey?: string,
) {
  const session = await prisma.mockInterviewSession.findFirst({
    where: { id: sessionId, userId },
    include: { questions: true },
  });

  if (!session) throw new Error("Session not found");
  if (session.status !== "IN_PROGRESS") throw new Error("Session not in progress");

  const question = await prisma.mockInterviewQuestion.findFirst({
    where: { id: questionId, sessionId },
  });

  if (!question) throw new Error("Question not found");

  if (session.expiresAt && session.expiresAt.getTime() < Date.now()) {
    throw new Error("Session expired");
  }

  // Check for duplicate submission by idempotency key, scoped to this user and session
  if (idempotencyKey) {
    const existing = await prisma.mockInterviewAnswer.findFirst({
      where: { idempotencyKey, sessionId, userId },
    });
    if (existing) return existing;
  }

  // Check if question is the current one (in sequence)
  const answeredCount = await prisma.mockInterviewAnswer.count({
    where: { sessionId, status: { in: ["SUBMITTED", "SKIPPED"] } },
  });

  const isCurrentQuestion = question.sequenceNumber === answeredCount + 1;
  if (!isCurrentQuestion && question.sequenceNumber > answeredCount + 1) {
    throw new Error("Cannot skip ahead. Answer questions in sequence.");
  }

  // Re-save the answer while the interview is still in progress (edited transcripts included)
  const existingForQuestion = await prisma.mockInterviewAnswer.findFirst({
    where: { sessionId, questionId },
  });
  if (existingForQuestion) {
    return prisma.mockInterviewAnswer.update({
      where: { id: existingForQuestion.id },
      data: {
        answerText,
        answerCode,
        programmingLanguage,
        status: "SUBMITTED",
        submittedAt: new Date(),
        updatedAt: new Date(),
      },
    });
  }

  try {
    return await prisma.mockInterviewAnswer.create({
      data: {
        sessionId,
        questionId,
        userId,
        answerText,
        answerCode,
        programmingLanguage,
        status: "SUBMITTED",
        idempotencyKey: idempotencyKey || `${sessionId}-${questionId}-${Date.now()}`,
      },
    });
  } catch (e) {
    // Lost a race against the unique(sessionId, questionId) constraint: return the winner.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const raced = await prisma.mockInterviewAnswer.findFirst({ where: { sessionId, questionId } });
      if (raced) return raced;
    }
    throw e;
  }
}

export async function requestHint(sessionId: string, userId: string, questionId: string) {
  const session = await prisma.mockInterviewSession.findFirst({
    where: { id: sessionId, userId },
  });

  if (!session) throw new Error("Session not found");

  const question = await prisma.mockInterviewQuestion.findFirst({
    where: { id: questionId, sessionId },
  });

  if (!question) throw new Error("Question not found");

  const hint = await generateHint(
    question.questionText,
    question.questionType,
    "", // No answer yet
    question.topicTags.join(", "),
    question.difficulty,
  );

  return { hint };
}

export async function skipQuestion(sessionId: string, userId: string, questionId: string) {
  const session = await prisma.mockInterviewSession.findFirst({
    where: { id: sessionId, userId },
  });

  if (!session) throw new Error("Session not found");
  if (session.status !== "IN_PROGRESS") throw new Error("Session not in progress");

  const question = await prisma.mockInterviewQuestion.findFirst({
    where: { id: questionId, sessionId },
  });

  if (!question) throw new Error("Question not found");

  // Check if it's the current question
  const answeredCount = await prisma.mockInterviewAnswer.count({
    where: { sessionId, status: { in: ["SUBMITTED", "SKIPPED"] } },
  });

  const isCurrentQuestion = question.sequenceNumber === answeredCount + 1;
  if (!isCurrentQuestion) {
    throw new Error("Can only skip the current question");
  }

  const existing = await prisma.mockInterviewAnswer.findFirst({
    where: { sessionId, questionId },
  });
  if (existing) {
    return prisma.mockInterviewAnswer.update({
      where: { id: existing.id },
      data: { answerText: "[SKIPPED]", status: "SKIPPED", updatedAt: new Date() },
    });
  }

  const answer = await prisma.mockInterviewAnswer.create({
    data: {
      sessionId,
      questionId,
      userId: session.userId,
      answerText: "[SKIPPED]",
      status: "SKIPPED",
      idempotencyKey: `${sessionId}-${questionId}-skip-${Date.now()}`,
    },
  });

  return answer;
}

export async function completeMockInterview(sessionId: string, userId: string) {
  const session = await prisma.mockInterviewSession.findFirst({
    where: { id: sessionId, userId },
    include: {
      questions: { orderBy: { sequenceNumber: "asc" } },
      answers: { orderBy: { submittedAt: "asc" } },
      evaluations: true,
    },
  });

  if (!session) throw new Error("Session not found");
  if (session.status !== "IN_PROGRESS") throw new Error("Session not in progress");

  // Claim the session atomically so completion cannot run twice.
  const claimed = await prisma.mockInterviewSession.update({
    where: { id: sessionId, status: "IN_PROGRESS" },
    data: { status: "COMPLETED" },
  });
  if (!claimed) throw new Error("Interview already completed");

  let released = false;
  try {
    // Evaluate all unanswered answers
    const unevaluatedAnswers = session.answers.filter(
      (a) => a.status === "SUBMITTED" && !session.evaluations.some((e) => e.answerId === a.id),
    );

    // Evaluations created during this run, keyed by answer id, so the report
    // sees the scores just calculated (not only the ones loaded up front).
    const evaluationsByAnswer = new Map(session.evaluations.map((e) => [e.answerId, e]));

    for (const answer of unevaluatedAnswers) {
      const question = session.questions.find((q) => q.id === answer.questionId);
      if (!question) continue;

      let evaluation: any;
      if (question.questionType === "CODING") {
        evaluation = await evaluateCodingAnswer(
          question as any,
          answer.answerCode || answer.answerText || "",
          answer.programmingLanguage || "javascript",
          question.evaluationRubric as any,
          question.evaluationRubric as any,
        );
      } else if (question.questionType === "SQL") {
        evaluation = await evaluateSQLAnswer(question as any, answer.answerText || "");
      } else {
        evaluation = await evaluateMockInterviewAnswer(
          question as any,
          answer.answerText || "",
          answer.answerCode || undefined,
          answer.programmingLanguage || undefined,
          {
            mode: session.mode,
            targetRole: session.targetRole || "",
            difficulty: question.difficulty,
            interviewStyle: session.interviewStyle,
          },
        );
      }

      const created = await prisma.mockInterviewEvaluation.create({
        data: {
          sessionId,
          questionId: question.id,
          answerId: answer.id,
          rubricVersion: evaluation.rubricVersion || "1.0",
          dimensionScores: evaluation.dimensionScores,
          overallScore: evaluation.overallScore,
          strengths: evaluation.strengths,
          improvements: evaluation.improvements,
          missingConcepts: evaluation.missingConcepts,
          evidence: evaluation.evidence,
          confidenceStatus: evaluation.confidenceStatus,
          evaluationStatus: evaluation.evaluationStatus,
        },
      });
      evaluationsByAnswer.set(answer.id, created);
    }

    // Generate report using the fresh evaluations above
    const questionsDetail = session.questions.map((q) => {
      const answer = session.answers.find((a) => a.questionId === q.id);
      const evaluation = answer ? evaluationsByAnswer.get(answer.id) : undefined;
      return {
        ...q,
        answerText: answer?.answerText,
        answerCode: answer?.answerCode,
        programmingLanguage: answer?.programmingLanguage,
        evaluation: evaluation
          ? {
              overallScore: evaluation.overallScore,
              dimensionScores: evaluation.dimensionScores,
              strengths: evaluation.strengths,
              improvements: evaluation.improvements,
              missingConcepts: evaluation.missingConcepts,
            }
          : null,
      };
    });

    let report: any;
    try {
      report = await generateMockInterviewReport(
        session.id,
        session.mode,
        session.targetRole || "",
        session.difficulty,
        session.interviewStyle,
        session.durationMinutes,
        session.startedAt && session.completedAt
          ? Math.round((new Date(session.completedAt).getTime() - new Date(session.startedAt).getTime()) / 60000)
          : session.durationMinutes,
        session.questions.length,
        session.answers.filter((a) => a.status === "SUBMITTED").length,
        session.answers.filter((a) => a.status === "SKIPPED").length,
        session.questions.filter((q) => q.turnType === "FOLLOW_UP").length,
        questionsDetail,
        session.targetRole || "",
        session.careerLevel || undefined,
        session.interviewStyle,
        {}, // skillBreakdown - would need to compute from evaluations
      );
    } catch (e) {
      console.error("Failed to generate AI report, using deterministic:", e);
      report = buildDeterministicReport(session.id, session.userId, questionsDetail, session.mode, session.targetRole || "");
    }

    await prisma.mockInterviewReport.create({
      data: {
        sessionId,
        userId,
        reportVersion: 1,
        overallScore: report.overallScore,
        skillBreakdown: report.skillBreakdown,
        summary: report.summary,
        recommendations: report.recommendations,
        evaluationCoverage: report.evaluationCoverage,
        limitations: report.limitations,
      },
    });

    const completed = await prisma.mockInterviewSession.update({
      where: { id: sessionId },
      data: {
        status: "COMPLETED",
        completedAt: new Date(),
      },
    });

    await recordUsage({
      operation: "mock_interview_complete",
      model: "unknown",
      inputTokens: 0,
      outputTokens: 0,
    });

    return { session: completed, report };
  } catch (e) {
    // Release the claim so the user can retry
    if (!released) {
      released = true;
      await prisma.mockInterviewSession.update({
        where: { id: sessionId },
        data: { status: "IN_PROGRESS" },
      });
    }
    throw e;
  }
}

export interface HistoryFilters {
  q?: string;
  status?: MockInterviewStatus;
  mode?: MockInterviewMode;
  sort?: "newest" | "oldest" | "score_desc" | "score_asc";
}

export async function getUserMockInterviewHistory(userId: string, page = 1, pageSize = 20, filters: HistoryFilters = {}) {
  const where: Prisma.MockInterviewSessionWhereInput = {
    userId,
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.mode ? { mode: filters.mode } : {}),
    ...(filters.q ? { targetRole: { contains: filters.q, mode: "insensitive" } } : {}),
  };
  const orderBy: Prisma.MockInterviewSessionOrderByWithRelationInput =
    filters.sort === "oldest"
      ? { createdAt: "asc" }
      : filters.sort === "score_desc"
        ? { report: { overallScore: { sort: "desc", nulls: "last" } } }
        : filters.sort === "score_asc"
          ? { report: { overallScore: { sort: "asc", nulls: "last" } } }
          : { createdAt: "desc" };

  const [sessions, total] = await Promise.all([
    prisma.mockInterviewSession.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        report: true,
        _count: { select: { questions: true, answers: true } },
      },
    }),
    prisma.mockInterviewSession.count({ where }),
  ]);

  return {
    sessions: sessions.map((s) => ({
      ...s,
      score: s.report?.overallScore ?? null,
      questionsAnswered: s._count.answers,
      totalQuestions: s._count.questions,
    })),
    pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
  };
}

export async function deleteMockInterview(sessionId: string, userId: string) {
  const session = await prisma.mockInterviewSession.findFirst({
    where: { id: sessionId, userId },
  });

  if (!session) throw new Error("Session not found");

  // Soft delete by marking as cancelled
  await prisma.mockInterviewSession.update({
    where: { id: sessionId },
    data: { status: "CANCELLED" },
  });

  return { ok: true };
}
