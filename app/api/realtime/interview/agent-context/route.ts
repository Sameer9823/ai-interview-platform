import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db/client";
import { startMockInterview } from "@/lib/ai/services/mock-interview-orchestrator";
import { buildInterviewerInstructions } from "@/lib/realtime/interviewer-prompt";
import { MockInterviewStatus } from "@prisma/client";
import { constantTimeEqual } from "@/lib/utils/constant-time";

function secretOk(req: Request) {
  const expected = (process.env.AVATAR_INGEST_SECRET ?? "").trim();
  if (!expected) return false;
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  return constantTimeEqual(token, expected);
}

const Schema = z.object({ sessionId: z.string().min(1) });

export async function POST(req: Request) {
  if (!secretOk(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "bad_request" }, { status: 400 }); }
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const mockSession = await db.mockInterviewSession.findUnique({ where: { id: parsed.data.sessionId }, include: { realtimeTurns: { orderBy: { seq: "asc" } } } });
  if (!mockSession) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const activeSession = mockSession;
  if (mockSession.status === MockInterviewStatus.READY) {
    await startMockInterview(mockSession.id, mockSession.userId);
  }

  const priorTurns = (mockSession.realtimeTurns ?? []).map((t) => ({ role: t.role as "user" | "assistant", text: t.text, interrupted: t.interrupted }));
  const instructions = buildInterviewerInstructions({ session: activeSession, jobDescription: null, resumeText: null, priorTurns });

  const remainingMs = mockSession.expiresAt ? mockSession.expiresAt.getTime() - Date.now() : mockSession.durationMinutes * 60 * 1000;
  return NextResponse.json({ instructions, voice: process.env.OPENAI_REALTIME_VOICE || "marin", model: process.env.OPENAI_REALTIME_MODEL || "gpt-realtime-2.1", remainingMs });
}

export async function GET(req: Request) {
  return POST(req);
}
