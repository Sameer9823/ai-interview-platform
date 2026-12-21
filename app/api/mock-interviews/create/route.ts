import { NextResponse } from "next/server";
import { getCurrent } from "@/lib/auth/session";
import { createVoiceInterview } from "@/lib/voice/voice-interview-orchestrator";
import { mockInterviewConfigSchema } from "@/lib/ai/schemas";

export async function POST(req: Request) {
  const { session, record } = await getCurrent();
  if (!session || !record) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = mockInterviewConfigSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });

  const input = parsed.data;

  try {
    const { mockSession, voiceSession } = await createVoiceInterview({
      userId: record.id,
      mode: input.mode,
      targetRole: input.targetRole,
      careerLevel: input.careerLevel,
      jobDescription: input.jobDescription,
      durationMinutes: input.durationMinutes,
      questionCount: input.questionCount,
      topics: input.topics,
      skills: input.skills,
      codingLanguage: input.codingLanguage,
      feedbackMode: input.feedbackMode,
      interviewStyle: input.interviewStyle,
      difficulty: input.difficulty,
      timezone: input.timezone,
      voiceMode: "VOICE_ONLY",
      voiceProvider: input.voiceProvider,
      language: input.language,
      voiceId: input.voiceId,
    });

    return NextResponse.json({ mockInterview: mockSession, voiceSession }, { status: 201 });
  } catch (e) {
    console.error("Mock interview creation error:", e);
    return NextResponse.json({ error: "Failed to create mock interview" }, { status: 500 });
  }
}
