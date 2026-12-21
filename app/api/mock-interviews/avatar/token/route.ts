import { NextResponse } from "next/server";
import { AccessToken } from "livekit-server-sdk";
import { getCurrent } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { z } from "zod";
import { MockInterviewStatus } from "@prisma/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const InputSchema = z.object({
  sessionId: z.string().min(1),
});

function readEnv(name: string): string {
  return (process.env[name] ?? "").trim();
}

export async function POST(req: Request) {
  const { session, record } = await getCurrent();
  if (!session || !record) {
    return NextResponse.json({ error: "unauthorized", message: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request", message: "Invalid JSON" }, { status: 400 });
  }
  const parsed = InputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "bad_request", message: "Invalid input" }, { status: 400 });
  }
  const { sessionId } = parsed.data;

  const mockSession = await db.mockInterviewSession.findFirst({
    where: { id: sessionId, userId: record.id },
    include: { voiceSession: true },
  });
  if (!mockSession) {
    return NextResponse.json({ error: "not_found", message: "Interview session not found" }, { status: 404 });
  }
  if (mockSession.status !== MockInterviewStatus.IN_PROGRESS && mockSession.status !== MockInterviewStatus.READY) {
    return NextResponse.json({ error: "invalid_state", message: `Cannot start avatar: session is ${mockSession.status}` }, { status: 409 });
  }

  const consent = await db.voiceConsentLog.findFirst({
    where: { userId: record.id, accepted: true },
    orderBy: { createdAt: "desc" },
  });
  if (!consent) {
    return NextResponse.json({ error: "consent_required", message: "Interview consent required" }, { status: 403 });
  }

  const livekitUrl = readEnv("LIVEKIT_URL");
  const apiKey = readEnv("LIVEKIT_API_KEY");
  const apiSecret = readEnv("LIVEKIT_API_SECRET");
  if (!livekitUrl || !apiKey || !apiSecret) {
    return NextResponse.json({ error: "not_configured", message: "LiveKit not configured" }, { status: 503 });
  }

  const roomName = `interview-${mockSession.id}`;
  const identity = `user-${record.id}`;
  const at = new AccessToken(apiKey, apiSecret, { identity, ttl: 600 });
  at.addGrant({ roomJoin: true, room: roomName, canPublish: true, canSubscribe: true });
  at.metadata = JSON.stringify({
    sessionId: mockSession.id,
    role: mockSession.targetRole ?? "",
    difficulty: mockSession.difficulty ?? "",
    configuration: mockSession.configuration,
  });

  const token = await at.toJwt();

  return NextResponse.json({ token, url: livekitUrl, roomName });
}
