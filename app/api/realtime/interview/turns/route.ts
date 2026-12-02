import { NextResponse } from "next/server";
import { getCurrent } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { MockInterviewStatus } from "@prisma/client";
import { checkUsageLimit, recordUsage } from "@/lib/ai/services/usage-manager";

const MAX_TURNS_PER_REQUEST = 50;
const MAX_TEXT_LENGTH = 4000;

export async function POST(req: Request) {
  const { session, record } = await getCurrent();
  if (!session || !record) return NextResponse.json({ error: "unauthorized", message: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body || !body.sessionId || !Array.isArray(body.turns)) {
    return NextResponse.json({ error: "bad_request", message: "sessionId and turns[] required" }, { status: 400 });
  }

  const { sessionId, turns } = body;
  if (turns.length === 0 || turns.length > MAX_TURNS_PER_REQUEST) {
    return NextResponse.json({ error: "bad_request", message: `turns must have 1-${MAX_TURNS_PER_REQUEST} items` }, { status: 400 });
  }

  const mockSession = await db.mockInterviewSession.findFirst({
    where: { id: sessionId, userId: record.id },
  });

  if (!mockSession) return NextResponse.json({ error: "not_found", message: "Session not found" }, { status: 404 });
  if (mockSession.status !== MockInterviewStatus.IN_PROGRESS) {
    return NextResponse.json({ error: "invalid_state", message: "Session not in progress" }, { status: 409 });
  }

  const limit = await checkUsageLimit("mock_interview_answer");
  if (!limit.allowed) return NextResponse.json({ error: "rate_limited", message: limit.reason }, { status: 429 });

  for (const t of turns) {
    if (typeof t.seq !== "number" || t.seq < 1) return NextResponse.json({ error: "bad_request", message: "seq must be positive int" }, { status: 400 });
    if (t.role !== "user" && t.role !== "assistant") return NextResponse.json({ error: "bad_request", message: "role must be user or assistant" }, { status: 400 });
    if (typeof t.text !== "string" || t.text.length > MAX_TEXT_LENGTH) return NextResponse.json({ error: "bad_request", message: `text max ${MAX_TEXT_LENGTH} chars` }, { status: 400 });
  }

  const data = turns.map((t: { seq: number; role: string; text: string; interrupted?: boolean }) => ({
    sessionId,
    seq: t.seq,
    role: t.role,
    text: t.text,
    interrupted: t.interrupted ?? false,
  }));

  const created = await db.realtimeTurn.createMany({
    data,
    skipDuplicates: true,
  });

  await recordUsage({ operation: "mock_interview_answer", model: "realtime", inputTokens: 0, outputTokens: 0 });

  return NextResponse.json({ created: created.count });
}