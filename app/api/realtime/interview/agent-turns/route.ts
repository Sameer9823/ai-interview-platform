import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db/client";
import { constantTimeEqual } from "@/lib/utils/constant-time";

const TurnSchema = z.object({ seq: z.number().int().positive(), role: z.enum(["user", "assistant"]), text: z.string().min(1).max(4000), interrupted: z.boolean().optional() });
const PayloadSchema = z.object({ sessionId: z.string().min(1), turns: z.array(TurnSchema).min(1).max(50) });

function secretOk(req: Request) {
  const expected = (process.env.AVATAR_INGEST_SECRET ?? "").trim();
  if (!expected) return false;
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  return constantTimeEqual(token, expected);
}

export async function POST(req: Request) {
  if (!secretOk(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "bad_request" }, { status: 400 }); }
  const parsed = PayloadSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const { sessionId, turns } = parsed.data;
  const session = await db.mockInterviewSession.findUnique({ where: { id: sessionId } });
  if (!session) return NextResponse.json({ error: "not_found" }, { status: 404 });

  await db.realtimeTurn.createMany({
    data: turns.map((t) => ({ sessionId, seq: t.seq, role: t.role, text: t.text, interrupted: t.interrupted ?? false })),
    skipDuplicates: true,
  });

  return NextResponse.json({ ok: true });
}
