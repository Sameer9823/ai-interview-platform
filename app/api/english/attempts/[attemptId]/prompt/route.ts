import { getCurrent } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { orderedQuestions } from "@/lib/english/attempt";
import { segments } from "@/lib/english/script";
import { logUsage, price } from "@/lib/english/usage";

const served = new Map<string, number>(); // shortcut: per server instance; move to the database for strict limits
const MAX_PLAYS = 3; // allows a reload or a network retry, not repeated listening

export async function GET(_: Request, { params }: { params: Promise<{ attemptId: string }> }) {
  const { record } = await getCurrent();
  if (!record) return new Response(null, { status: 401 });
  const { attemptId } = await params;
  const attempt = await db.assessmentAttempt.findFirst({
    where: { id: attemptId, userId: record.id, status: "IN_PROGRESS", expiresAt: { gt: new Date() } },
    include: { responses: true, assessment: { include: { sections: { include: { questions: true } } } } },
  });
  if (!attempt) return new Response(null, { status: 404 });
  const done = new Set(attempt.responses.map((r) => r.questionId));
  const current = orderedQuestions(attempt.assessment.sections).find((s) => !done.has(s.question.id));
  if (!current) return new Response(null, { status: 404 });

  const key = `${attemptId}:${current.question.id}`;
  const plays = (served.get(key) ?? 0) + 1;
  if (plays > MAX_PLAYS) return new Response(null, { status: 429 });
  served.set(key, plays);

  const parts = segments(current.question.stimulus, current.question.prompt);
  try {
    const clips = await Promise.all(
      parts.map(async (p) => {
        const res = await fetch("https://api.openai.com/v1/audio/speech", {
          method: "POST",
          headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({ model: process.env.TTS_MODEL || "tts-1", voice: p.voice, input: p.text, response_format: "mp3" }),
          signal: AbortSignal.timeout(30_000),
        });
        if (!res.ok) throw new Error(`Speech generation failed: ${res.status}`);
        return Buffer.from(await res.arrayBuffer());
      }),
    );
    const chars = parts.reduce((n, p) => n + p.text.length, 0);
    await logUsage(record.id, "tts", price(chars / 1e6, process.env.TTS_USD_PER_MILLION_CHARS));
    return new Response(Buffer.concat(clips), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
  } catch (error) {
    console.error(error);
    return new Response(null, { status: 502 });
  }
}
