import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { constantTimeEqual } from "@/lib/utils/constant-time";
import { fluency, windows, wordErrorRate } from "@/lib/english/metrics";
import { assessPronunciation, transcribe } from "@/lib/english/speech";
import { getRecording, deleteRecording } from "@/lib/english/storage";
import { rate } from "@/lib/english/rate";
import { logUsage, price } from "@/lib/english/usage";
import { buildReport, RUBRIC_VERSION, scoreTask, type Measured } from "@/lib/english/scoring";

export const maxDuration = 300;
const MAX_TRIES = 3;
const MAX_JOBS_PER_RUN = 20;

/** Worker: call every minute with `Authorization: Bearer $CRON_SECRET`. The response table is the job queue. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!secret || token.length === 0 || !constantTimeEqual(token, secret)) return new NextResponse(null, { status: 401 });

  const free = { evaluatedAt: null, tries: { lt: MAX_TRIES }, OR: [{ lockedUntil: null }, { lockedUntil: { lt: new Date() } }] };
  const jobs = await db.assessmentResponse.findMany({
    where: { ...free, attempt: { status: { in: ["SUBMITTED", "EVALUATING"] } } },
    include: { question: { include: { section: true } }, attempt: { select: { userId: true, accent: true } } },
    orderBy: { submittedAt: "asc" },
    take: MAX_JOBS_PER_RUN,
  });

  let processed = 0;
  for (const job of jobs) {
    // Claim the row so that overlapping runs do not pay for the same recording twice.
    const claim = await db.assessmentResponse.updateMany({
      where: { id: job.id, ...free },
      data: { lockedUntil: new Date(Date.now() + 10 * 60_000), tries: { increment: 1 } },
    });
    if (!claim.count) continue;
    await db.assessmentAttempt.update({ where: { id: job.attemptId }, data: { status: "EVALUATING" } });
    try {
      if (job.audioKey) {
        const wav = await getRecording(job.audioKey);
        const t = await transcribe(wav);
        const userId = job.attempt.userId;
        const audioSeconds = (wav.byteLength - 44) / 32000; // 16 kHz, 16-bit mono
        await logUsage(userId, "transcribe", price(audioSeconds / 60, process.env.TRANSCRIBE_USD_PER_MINUTE));
        const task = job.question.section.taskType;
        const repetition = task === "SENTENCE_REPETITION" || task === "READING"; // scored against the given text
        const pronunciation: { seconds: number; reference: string; result: Record<string, unknown> }[] = [];
        const azureOn = !!process.env.AZURE_SPEECH_KEY;
        for (const w of azureOn ? windows(t.words) : []) {
          const reference = repetition ? job.question.prompt : w.text;
          pronunciation.push({ seconds: w.to - w.from, reference: repetition ? "prompt" : "transcript", result: await assessPronunciation(wav, w.from, w.to, reference, job.attempt.accent === "UK" ? "en-GB" : "en-US") });
        }
        const scores = { ...fluency(t.words), ...(repetition && { wordErrorRate: wordErrorRate(job.question.prompt, t.text) }) };
        const evidence = JSON.parse(JSON.stringify({ pronunciation }));
        await db.assessmentResponse.update({ where: { id: job.id }, data: { transcript: JSON.parse(JSON.stringify(t)) } });
        await db.assessmentEvaluation.upsert({
          where: { responseId_rubricVersion: { responseId: job.id, rubricVersion: "speech-1" } },
          create: { responseId: job.id, rubricVersion: "speech-1", scores, evidence },
          update: { scores, evidence },
        });
        const assessed = pronunciation.reduce((n, p) => n + p.seconds, 0);
        if (assessed) await logUsage(userId, "pronunciation", price(assessed / 3600, process.env.PRONUNCIATION_USD_PER_HOUR));
        const q = job.question;
        const needsRating = !repetition; // word accuracy alone scores repetition and reading
        const rated = t.words.length && needsRating ? await rate({ task, stimulus: q.stimulus, prompt: q.prompt, expected: q.referenceAnswer, transcript: t.text }) : null;
        const rating = rated?.rating;
        if (rated) {
          const { inputTokens, outputTokens } = rated.usage;
          const input = price(inputTokens / 1e6, process.env.AI_USD_PER_MILLION_INPUT);
          const output = price(outputTokens / 1e6, process.env.AI_USD_PER_MILLION_OUTPUT);
          await logUsage(userId, "rating", input === null || output === null ? null : input + output, inputTokens, outputTokens);
        }
        const seconds = pronunciation.reduce((n, p) => n + p.seconds, 0);
        const azure = (key: string) => !azureOn ? null : (seconds ? pronunciation.reduce((n, p) => n + Number(p.result[key] ?? 0) * p.seconds, 0) / seconds : 0);
        const measured: Measured = {
          content: needsRating ? (rating?.content ?? 0) * 25 : undefined, grammar: (rating?.grammar ?? 0) * 25, vocabulary: (rating?.vocabulary ?? 0) * 25, construction: (rating?.construction ?? 0) * 25,
          pronunciation: azure("AccuracyScore"), fluency: azure("FluencyScore"),
          accuracy: 100 * Math.max(0, 1 - wordErrorRate(q.prompt, t.text)),
        };
        await saveScore(job.id, task, measured, rating ?? {});
      } else {
        await saveScore(job.id, job.question.section.taskType, {}, {});
      }
      await db.assessmentResponse.update({ where: { id: job.id }, data: { evaluatedAt: new Date(), lockedUntil: null, lastError: null } });
      processed++;
    } catch (error) {
      console.error(error);
      await db.assessmentResponse.update({
        where: { id: job.id },
        data: { lockedUntil: new Date(Date.now() + 60_000), lastError: String(error).slice(0, 500) },
      });
      if (job.tries + 1 >= MAX_TRIES) await db.assessmentAttempt.update({ where: { id: job.attemptId }, data: { status: "FAILED" } });
    }
  }
  await finalize();

  // Responses that have exhausted their retries are excluded by the claim
  // filter above, so they would stay EVALUATING forever. Mark those attempts
  // failed when nothing left can be retried.
  const stuck = await db.assessmentAttempt.findMany({
    where: { status: "EVALUATING" },
    include: { responses: true },
    take: 50,
  });
  for (const attempt of stuck) {
    const pending = attempt.responses.filter((r) => r.evaluatedAt == null);
    if (pending.length > 0 && pending.every((r) => (r.tries ?? 0) >= MAX_TRIES)) {
      await db.assessmentAttempt.update({ where: { id: attempt.id }, data: { status: "FAILED" } });
    }
  }

  // Delete recordings whose retention date has passed
  const expired = await db.assessmentResponse.findMany({
    where: { audioDeleteAt: { lt: new Date() }, audioKey: { not: null } },
    select: { id: true, audioKey: true },
  });
  for (const r of expired) {
    if (r.audioKey) await deleteRecording(r.audioKey).catch(() => {});
    await db.assessmentResponse.delete({ where: { id: r.id } });
  }

  return NextResponse.json({ processed });
}

async function saveScore(responseId: string, task: Parameters<typeof scoreTask>[0], measured: Measured, evidence: object) {
  const scores = scoreTask(task, measured);
  await db.assessmentEvaluation.upsert({
    where: { responseId_rubricVersion: { responseId, rubricVersion: RUBRIC_VERSION } },
    create: { responseId, rubricVersion: RUBRIC_VERSION, scores, evidence },
    update: { scores, evidence },
  });
}

async function finalize() {
  const attempts = await db.assessmentAttempt.findMany({
    where: { status: "EVALUATING", responses: { every: { evaluatedAt: { not: null } } } },
    include: { responses: { include: { question: { include: { section: true } }, evaluations: { where: { rubricVersion: RUBRIC_VERSION } } } } },
    take: 20,
  });
  for (const attempt of attempts) {
    const answers = attempt.responses.map((r) => ({
      task: r.question.section.taskType,
      ...(r.evaluations[0]!.scores as unknown as ReturnType<typeof scoreTask>),
    }));
    const { overall, ...breakdown } = buildReport(answers);
    const data = { overallScore: overall, breakdown: { ...breakdown, rubricVersion: RUBRIC_VERSION } };
    await db.assessmentReport.upsert({ where: { attemptId: attempt.id }, create: { attemptId: attempt.id, ...data }, update: data });
    await db.assessmentAttempt.update({ where: { id: attempt.id }, data: { status: "COMPLETED" } });
  }
}
