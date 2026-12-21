import { NextResponse } from "next/server";
import { getCurrent } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { completeMockInterview } from "@/lib/ai/services/mock-interview-orchestrator";
import { generateStructured } from "@/lib/ai/samai-service";
import { z } from "zod";
import { checkUsageLimit, recordUsage } from "@/lib/ai/services/usage-manager";

const TurnSchema = z.object({
  role: z.enum(["user", "assistant"]),
  text: z.string(),
  interrupted: z.boolean().optional(),
});

const CompleteOutputSchema = z.object({
  exchanges: z.array(z.object({
    questionId: z.string().optional(),
    questionText: z.string(),
    answerText: z.string().optional(),
    questionType: z.string(),
    difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
    topicTags: z.array(z.string()).default([]),
    evaluationRubric: z.array(z.object({
      name: z.string(),
      description: z.string(),
      weight: z.number().min(0).max(1),
    })).min(1).max(10),
  })).min(1),
});

const DIFFICULTY_MAP: Record<string, "BEGINNER" | "INTERMEDIATE" | "ADVANCED"> = {
  EASY: "BEGINNER",
  MEDIUM: "INTERMEDIATE",
  HARD: "ADVANCED",
  ADAPTIVE: "INTERMEDIATE",
};

export async function POST(req: Request) {
  const { session, record } = await getCurrent();
  if (!session || !record) return NextResponse.json({ error: "unauthorized", message: "Unauthorized" }, { status: 401 });

  const { sessionId } = await req.json().catch(() => ({ sessionId: "" as string }));
  if (!sessionId) return NextResponse.json({ error: "bad_request", message: "sessionId required" }, { status: 400 });

  // Load session with turns
  const mockSession = await db.mockInterviewSession.findFirst({
    where: { id: sessionId, userId: record.id },
    include: {
      realtimeTurns: { orderBy: { seq: "asc" } },
      questions: true,
      answers: true,
    },
  });

  if (!mockSession) return NextResponse.json({ error: "not_found", message: "Session not found" }, { status: 404 });
  if (mockSession.status !== "IN_PROGRESS") {
    return NextResponse.json({ error: "invalid_state", message: "Session not in progress" }, { status: 409 });
  }

  // Rate limit before claiming so failed validation doesn't leave the session COMPLETED.
  const limit = await checkUsageLimit("mock_interview_answer");
  if (!limit.allowed) return NextResponse.json({ error: "rate_limited", message: limit.reason }, { status: 429 });

  // Build transcript from turns
  const turns = mockSession.realtimeTurns;
  if (turns.length < 2) {
    return NextResponse.json({ error: "empty_transcript", message: "Candidate said almost nothing" }, { status: 422 });
  }

  const transcript = turns.map(t => `${t.role === "user" ? "Candidate" : "Interviewer"}: ${t.text}`).join("\n\n");

  // Extract Q/A exchanges using LLM
  const prompt = `Extract question-answer exchanges from this interview transcript. The interviewer speaks first with a question, then the candidate answers. Return structured exchanges.

Transcript:
${transcript}

Rules:
- Each exchange has one question (interviewer) and one answer (candidate).
- If a question has no clear answer, omit it.
- Map difficulty: EASY/MEDIUM/HARD/ADAPTIVE -> BEGINNER/INTERMEDIATE/ADVANCED/INTERMEDIATE.
- questionType must be one of: MULTIPLE_CHOICE, SINGLE_ANSWER, SHORT_ANSWER, LONG_ANSWER, CODING, SQL, SCENARIO, BEHAVIORAL, SYSTEM_DESIGN, COMMUNICATION.
- DO NOT include CODING or SQL types (they need special handling).
- evaluationRubric: 1-10 criteria, weights sum to 1.
- Return at least one exchange.`;

  let exchanges: any[] = [];
  try {
    const result = await generateStructured(CompleteOutputSchema, {
      system: "You are an interview transcript analyzer.",
      prompt,
      temperature: 0.2,
      maxTokens: 4000,
    });
    exchanges = result.object.exchanges;
  } catch (e) {
    console.error("[realtime/complete] extraction failed:", e);
    return NextResponse.json({ error: "extraction_failed", message: "Failed to extract exchanges" }, { status: 500 });
  }

  if (exchanges.length === 0) {
    return NextResponse.json({ error: "empty_transcript", message: "No valid exchanges found" }, { status: 422 });
  }

  // Claim the session atomically before any DB writes so completion cannot run twice.
  const claimed = await db.mockInterviewSession.update({
    where: { id: sessionId, status: "IN_PROGRESS" },
    data: { status: "COMPLETED" },
  });
  if (!claimed) {
    return NextResponse.json({ error: "invalid_state", message: "Interview already completed" }, { status: 409 });
  }

  try {
    // Idempotent: check existing questions/answers for this session
    const existingQs = mockSession.questions;
    const existingAs = mockSession.answers;

  // Create questions and answers
  for (const ex of exchanges) {
    // Skip if already exists (by question text match)
    const existing = existingQs.find(q => q.questionText === ex.questionText);
    if (existing) continue;

    const difficulty = DIFFICULTY_MAP[ex.difficulty] || "INTERMEDIATE";
    const question = await db.mockInterviewQuestion.create({
      data: {
        sessionId,
        sequenceNumber: existingQs.length + 1,
        turnType: "QUESTION",
        questionType: ex.questionType,
        questionText: ex.questionText,
        topicTags: ex.topicTags,
        difficulty,
        sourceType: "AI_GENERATED",
        evaluationRubric: ex.evaluationRubric,
        expectedAnswerMetadata: {},
      },
    });
    existingQs.push(question);

    if (ex.answerText) {
      await db.mockInterviewAnswer.create({
        data: {
          sessionId,
          questionId: question.id,
          userId: record.id,
          answerText: ex.answerText,
          status: "SUBMITTED",
          idempotencyKey: `${sessionId}-${question.id}-${Date.now()}`,
        },
      });
    }
  }

  // Complete the interview
  await completeMockInterview(sessionId, record.id);

  await recordUsage({ operation: "mock_interview_complete", model: "realtime", inputTokens: 0, outputTokens: 0 });

  return NextResponse.json({ success: true, exchanges: exchanges.length });
  } catch (e) {
    // Release claim back to IN_PROGRESS on failure
    await db.mockInterviewSession.update({
      where: { id: sessionId },
      data: { status: "IN_PROGRESS" },
    }).catch(() => {});
    throw e;
  }
}