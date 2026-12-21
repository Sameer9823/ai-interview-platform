import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { assessmentQuestionKey, selectNewQuestions } from "@/lib/english/bank-key";
import { TASK_TYPES } from "@/lib/english/validation";

type Item = { prompt: string; stimulus?: string; referenceAnswer?: string };

const bank = Object.fromEntries(
  TASK_TYPES.map((task) => [
    task,
    JSON.parse(readFileSync(path.join(process.cwd(), "prisma", "english-bank", `${task}.json`), "utf8")) as Item[],
  ]),
) as Record<(typeof TASK_TYPES)[number], Item[]>;

describe("english bank seed idempotency", () => {
  it("adds nothing when run again over the same bank", () => {
    for (const task of TASK_TYPES) {
      const existing = bank[task].map((q) => assessmentQuestionKey(q.stimulus, q.prompt));
      const secondRun = selectNewQuestions(bank[task], existing);
      expect(secondRun, task).toEqual([]);
    }
  });

  it("treats a null stimulus and an empty stimulus as the same key", () => {
    expect(assessmentQuestionKey(null, "prompt")).toBe(assessmentQuestionKey("", "prompt"));
  });

  it("deduplicates repeated items inside a single load", () => {
    const items = [{ prompt: "a", stimulus: "s" }, { prompt: "a", stimulus: "s" }, { prompt: "b" }];
    expect(selectNewQuestions(items, [])).toEqual([{ prompt: "a", stimulus: "s" }, { prompt: "b" }]);
  });
});
