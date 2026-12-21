import { NextResponse } from "next/server";
import { getCurrent } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { hashIp } from "@/lib/utils/constant-time";

export async function GET(req: Request) {
  const { session, record } = await getCurrent();
  if (!session || !record) return NextResponse.json({ hasConsent: false }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("sessionId");

  const consent = await db.voiceConsentLog.findFirst({
    where: { userId: record.id, accepted: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ hasConsent: !!consent });
}

export async function POST(req: Request) {
  const { session, record } = await getCurrent();
  if (!session || !record) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { sessionId, version, accepted } = await req.json().catch(() => ({}));
  if (!sessionId || !version || accepted !== true) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  await db.voiceConsentLog.create({
    data: {
      userId: record.id,
      sessionId,
      version,
      accepted: true,
      ipHash: hashIp(req.headers.get("x-forwarded-for") ?? "unknown"),
      userAgent: req.headers.get("user-agent") ?? undefined,
    },
  });

  return NextResponse.json({ success: true });
}