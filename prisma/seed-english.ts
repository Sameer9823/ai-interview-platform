// Loads the English assessment question bank (prisma/english-bank/*.json) into the database.
//
//   npm run db:seed:english
//
// Safe to run more than once: a question is only added if the same stimulus and prompt is not already there.
// It uses the same assessment as the built-in practice test (SAMPLE_TITLE), so "Practice" and the full test
// draw from the whole bank. Existing sections keep their time limits and draw counts.
import { PrismaClient, type EnglishTaskType } from "@prisma/client";
import { readFileSync } from "node:fs";
import path from "node:path";
import { SAMPLE_TITLE } from "../lib/english/sample";
import { assessmentQuestionKey, selectNewQuestions } from "../lib/english/bank-key";

const db = new PrismaClient();

type Item = { prompt: string; stimulus?: string; referenceAnswer?: string };

/** Seconds are for one question. drawCount is how many questions (or audio scripts) one test takes from the bank. */
const SECTIONS: { taskType: EnglishTaskType; prepSeconds: number; responseSeconds: number; drawCount: number }[] = [
  { taskType: "READING", prepSeconds: 8, responseSeconds: 30, drawCount: 3 },
  { taskType: "SENTENCE_REPETITION", prepSeconds: 0, responseSeconds: 15, drawCount: 12 },
  { taskType: "SHORT_ANSWER", prepSeconds: 0, responseSeconds: 10, drawCount: 12 },
  { taskType: "SENTENCE_BUILD", prepSeconds: 0, responseSeconds: 15, drawCount: 10 },
  { taskType: "CONVERSATION", prepSeconds: 0, responseSeconds: 15, drawCount: 2 },
  { taskType: "PASSAGE", prepSeconds: 0, responseSeconds: 20, drawCount: 2 },
  { taskType: "STORY_RETELLING", prepSeconds: 10, responseSeconds: 40, drawCount: 2 },
  { taskType: "OPEN_OPINION", prepSeconds: 0, responseSeconds: 40, drawCount: 2 },
];

const load = (taskType: string): Item[] => JSON.parse(readFileSync(path.join(__dirname, "english-bank", `${taskType}.json`), "utf8"));

async function main() {
  const assessment =
    (await db.englishAssessment.findFirst({ where: { title: SAMPLE_TITLE } })) ??
    (await db.englishAssessment.create({ data: { title: SAMPLE_TITLE, status: "PUBLISHED" } }));

  let added = 0;
  for (const s of SECTIONS) {
    const section = await db.assessmentSection.upsert({
      where: { assessmentId_taskType: { assessmentId: assessment.id, taskType: s.taskType } },
      create: { assessmentId: assessment.id, ...s },
      update: {},
    });
    const existing = await db.assessmentQuestion.findMany({ where: { sectionId: section.id }, select: { prompt: true, stimulus: true } });
    const have = new Set(existing.map((q) => assessmentQuestionKey(q.stimulus, q.prompt)));
    const fresh = selectNewQuestions(load(s.taskType), have);
    // createMany keeps the file order in createdAt, which the app uses to keep questions that share a script together.
    for (let i = 0; i < fresh.length; i += 200) {
      await db.assessmentQuestion.createMany({
        data: fresh.slice(i, i + 200).map((q) => ({
          sectionId: section.id,
          prompt: q.prompt,
          stimulus: q.stimulus ?? null,
          referenceAnswer: q.referenceAnswer ?? null,
        })),
      });
    }
    added += fresh.length;
    console.log(`${s.taskType}: ${fresh.length} added, ${existing.length} already there`);
  }
  console.log(`Done. ${added} questions added to "${SAMPLE_TITLE}".`);
}

main().finally(() => db.$disconnect());
