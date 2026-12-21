import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrent } from "@/lib/auth/session";
import { submitMockInterviewAnswer, requestHint, skipQuestion } from "@/lib/ai/services/mock-interview-orchestrator";
import { checkUsageLimit, recordUsage } from "@/lib/ai/services/usage-manager";

const answerSchema = z.object({
  sessionId: z.string().min(1),
  questionId: z.string().min(1),
  answerText: z.string().max(20000).default(""),
  answerCode: z.string().max(20000).optional(),
  programmingLanguage: z.string().optional(),
  idempotencyKey: z.string().optional(),
});

export async function POST(req: Request) {
  const { session } = await getCurrent();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = answerSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });

  const { sessionId, questionId, answerText, answerCode, programmingLanguage, idempotencyKey } = parsed.data;

  const limit = await checkUsageLimit("mock_interview_answer");
  if (!limit.allowed) return NextResponse.json({ error: limit.reason || "Daily limit reached" }, { status: 429 });

  try {
    const answer = await submitMockInterviewAnswer(
      sessionId,
      session.id,
      questionId,
      answerText,
      answerCode,
      programmingLanguage,
      idempotencyKey
    );

    await recordUsage({ operation: "mock_interview_answer", model: "browser", inputTokens: 0, outputTokens: 0 });

    return NextResponse.json({ answer });
  } catch (e) {
    console.error("Submit answer error:", e);
    const error = e instanceof Error ? e.message : "Failed to submit answer";
    let status = 500;
    if (error === "Session not found") status = 404;
    else if (error.includes("not in progress") || error.includes("sequence") || error.includes("expired")) status = 409;
    else if (error.includes("Unauthorized") || error.includes("Forbidden")) status = 403;
    return NextResponse.json({ error: status === 500 ? "Failed to submit answer" : error }, { status });
  }
}