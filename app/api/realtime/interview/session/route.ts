import { NextResponse } from "next/server";
import { createRealtimeClientSecret } from "samai-sdk/voice";
import { getCurrent } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { startMockInterview } from "@/lib/ai/services/mock-interview-orchestrator";
import { checkUsageLimit, recordUsage } from "@/lib/ai/services/usage-manager";
import { buildInterviewerInstructions } from "@/lib/realtime/interviewer-prompt";
import { OPENAI_API_KEY, OPENAI_REALTIME_MODEL, OPENAI_REALTIME_VOICE, OPENAI_REALTIME_TRANSCRIBE_MODEL, OPENAI_BASE_URL } from "@/lib/realtime/server-config";
import { REALTIME_MODELS, DEFAULT_REALTIME_MODEL, DEFAULT_REALTIME_VOICE, CLIENT_SECRET_TTL_SECONDS, REALTIME_SESSION_CONFIG, isRealtimeModel } from "@/lib/realtime/config";
import { MockInterviewStatus } from "@prisma/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function classify(status: number, body: string) {
  if (status === 401 || status === 403) return { error: "auth_failed", message: "Server not authorised with OpenAI. Check OPENAI_API_KEY." };
  if (status === 429) return { error: "rate_limited", message: "OpenAI rate limiting. Try again shortly." };
  if (status === 404) return { error: "model_unavailable", message: "Realtime model not available for this API key." };
  if (/model/i.test(body)) return { error: "model_unavailable", message: "Realtime model not available." };
  return { error: "session_failed", message: "Could not start realtime session. Please try again." };
}

export async function POST(req: Request) {
  const { session, record } = await getCurrent();
  if (!session || !record) return NextResponse.json({ error: "unauthorized", message: "Unauthorized" }, { status: 401 });

  const { sessionId } = await req.json().catch(() => ({ sessionId: "" as string }));
  if (!sessionId) return NextResponse.json({ error: "bad_request", message: "sessionId required" }, { status: 400 });

  const mockSession = await db.mockInterviewSession.findFirst({
    where: { id: sessionId, userId: record.id },
    include: {
      voiceSession: true,
      realtimeTurns: { orderBy: { seq: "asc" } },
    },
  });

  if (!mockSession) return NextResponse.json({ error: "not_found", message: "Interview session not found" }, { status: 404 });
  if (mockSession.status !== MockInterviewStatus.IN_PROGRESS && mockSession.status !== MockInterviewStatus.READY) {
    return NextResponse.json({ error: "invalid_state", message: `Cannot start realtime: session is ${mockSession.status}` }, { status: 409 });
  }
  if (!mockSession.voiceSession) {
    return NextResponse.json({ error: "no_voice", message: "Voice session not enabled" }, { status: 400 });
  }

  const consent = await db.voiceConsentLog.findFirst({
    where: { userId: record.id, accepted: true },
    orderBy: { createdAt: "desc" },
  });
  if (!consent) {
    return NextResponse.json({ error: "consent_required", message: "Voice consent required before recording" }, { status: 403 });
  }

  if (mockSession.expiresAt && mockSession.expiresAt.getTime() < Date.now()) {
    return NextResponse.json({ error: "expired", message: "Session has expired" }, { status: 409 });
  }

  const limit = await checkUsageLimit("mock_interview_answer");
  if (!limit.allowed) return NextResponse.json({ error: "rate_limited", message: limit.reason }, { status: 429 });

  const apiKey = OPENAI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "auth_failed", message: "OPENAI_API_KEY not configured" }, { status: 500 });

  let activeSession = mockSession;
  if (mockSession.status === MockInterviewStatus.READY) {
    const started = await startMockInterview(sessionId, record.id);
    activeSession = { ...mockSession, ...started };
  }

  const priorTurns = mockSession.realtimeTurns.map(t => ({
    role: t.role as "user" | "assistant",
    text: t.text,
    interrupted: t.interrupted,
  }));

  const instructions = buildInterviewerInstructions({
    session: activeSession,
    jobDescription: mockSession.jobDescriptionSnapshot ? (mockSession.jobDescriptionSnapshot as any)?.text : null,
    resumeText: null,
    priorTurns,
  });

  const model = OPENAI_REALTIME_MODEL && isRealtimeModel(OPENAI_REALTIME_MODEL) ? OPENAI_REALTIME_MODEL : DEFAULT_REALTIME_MODEL;
  const voice = OPENAI_REALTIME_VOICE || DEFAULT_REALTIME_VOICE;
  const transcribeModel = OPENAI_REALTIME_TRANSCRIBE_MODEL || "gpt-4o-transcribe";

  try {
    const { value, expiresAt } = await createRealtimeClientSecret({
      apiKey,
      model,
      session: {
        instructions,
        output_modalities: ["audio"],
        audio: {
          input: {
            format: { type: "audio/pcm", rate: 24000 },
            transcription: { model: transcribeModel },
            turn_detection: {
              type: "semantic_vad",
              eagerness: "low",
              create_response: true,
              interrupt_response: true,
            },
          },
          output: { format: { type: "audio/pcm", rate: 24000 }, voice },
        },
      },
      ttlSeconds: CLIENT_SECRET_TTL_SECONDS,
      baseUrl: OPENAI_BASE_URL,
    });

    await recordUsage({ operation: "mock_interview_create", model, inputTokens: 0, outputTokens: 0 });

    const remainingMs = mockSession.expiresAt ? mockSession.expiresAt.getTime() - Date.now() : mockSession.durationMinutes * 60 * 1000;
    const nextSeq = mockSession.realtimeTurns.length + 1;

    const expiresAtDate = expiresAt != null ? new Date(typeof expiresAt === "number" ? expiresAt : expiresAt) : new Date(Date.now() + CLIENT_SECRET_TTL_SECONDS * 1000);

    return NextResponse.json({
      clientSecret: value,
      expiresAt: expiresAtDate.toISOString(),
      model,
      voice,
      instructions,
      nextSeq,
      remainingMs,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const statusMatch = /\((\d{3})/.exec(msg);
    const status = statusMatch ? Number(statusMatch[1]) : 500;
    console.error("[realtime/session] failed:", msg);
    return NextResponse.json(classify(status, msg), { status: status >= 400 && status < 600 ? status : 502 });
  }
}