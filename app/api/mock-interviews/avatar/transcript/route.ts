import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SegmentSchema = z.object({
  speaker: z.enum(["interviewer", "candidate"]),
  text: z.string().min(1).max(20000),
});

const PayloadSchema = z.object({
  sessionId: z.string().min(1),
  segments: z.array(SegmentSchema).min(1).max(5000),
});

function secretOk(req: Request): boolean {
  const expected = (process.env.AVATAR_INGEST_SECRET ?? "").trim();
  if (!expected) return false;
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  return token.length > 0 && token === expected;
}

export async function POST(req: Request) {
  if (!secretOk(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const parsed = PayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
