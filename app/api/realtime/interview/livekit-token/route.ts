import { NextResponse } from "next/server";
import { AccessToken } from "livekit-server-sdk";
import { getCurrent } from "@/lib/auth/session";
import { z } from "zod";
import { checkUsageLimit } from "@/lib/ai/services/usage-manager";
import { validateRealtimeSessionAccess } from "@/lib/realtime/interview-guards";
import { startMockInterview } from "@/lib/ai/services/mock-interview-orchestrator";
import { MockInterviewStatus } from "@prisma/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const InputSchema = z.object({ sessionId: z.string().min(1) });

function env(name: string) { return (process.env[name] ?? "").trim(); }

export async function POST(req: Request) {
  const { session, record } = await getCurrent();
  if (!session || !record) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "bad_request" }, { status: 400 }); }
  const parsed = InputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const { session: mockSession, error } = await validateRealtimeSessionAccess(parsed.data.sessionId, record.id);
  if (error) return NextResponse.json({ error: error.code, message: error.message }, { status: error.status });

  if (mockSession.status === MockInterviewStatus.READY) {
    await startMockInterview(parsed.data.sessionId, record.id);
  }

  const limit = await checkUsageLimit("mock_interview_answer");
  if (!limit.allowed) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

  const url = env("LIVEKIT_URL");
  const apiKey = env("LIVEKIT_API_KEY");
  const apiSecret = env("LIVEKIT_API_SECRET");
  if (!url || !apiKey || !apiSecret) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const roomName = `interview-${mockSession.id}`;
  const at = new AccessToken(apiKey, apiSecret, { identity: `user-${record.id}`, ttl: 600 });
  at.addGrant({ roomJoin: true, room: roomName, canPublish: true, canSubscribe: true });
  at.metadata = JSON.stringify({ sessionId: mockSession.id });

  const token = await at.toJwt();
  return NextResponse.json({ url, token, nextSeq: mockSession.realtimeTurns.length + 1 });
}
