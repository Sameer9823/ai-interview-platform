import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { questionSchema, TASK_TYPES } from "@/lib/english/validation";
import { segments } from "@/lib/english/script";

type Item = { prompt: string; stimulus?: string; referenceAnswer?: string };
const bank = Object.fromEntries(
  TASK_TYPES.map((t) => [t, JSON.parse(readFileSync(path.join(process.cwd(), "prisma", "english-bank", `${t}.json`), "utf8")) as Item[]]),
) as Record<(typeof TASK_TYPES)[number], Item[]>;

describe("english question bank", () => {
  it("holds at least 1000 questions", () => {
    expect(Object.values(bank).flat().length).toBeGreaterThanOrEqual(1000);
  });

  for (const task of TASK_TYPES) {
    describe(task, () => {
      it("has no duplicate questions", () => {
        const keys = bank[task].map((q) => `${q.stimulus ?? ""}\u0000${q.prompt}`);
        expect(new Set(keys).size).toBe(keys.length);
      });

      it("passes the same validation as the admin form", () => {
        for (const q of bank[task]) {
          const parsed = questionSchema.safeParse({ taskType: task, prepSeconds: 0, responseSeconds: 30, stimulus: "", referenceAnswer: "", ...q });
          expect(parsed.success, JSON.stringify(q)).toBe(true);
        }
      });
    });
  }

  it("sentence builds have three phrases that are not already in the correct order", () => {
    for (const q of bank.SENTENCE_BUILD) {
      const phrases = q.stimulus!.split(" / ");
      expect(phrases).toHaveLength(3);
      const joined = phrases.join(" ").replace(/[.,]/g, "").toLowerCase();
      expect(joined).not.toBe(q.referenceAnswer!.replace(/[.,]/g, "").toLowerCase());
    }
  });

  it("conversations use only Man and Woman voices, passages use none", () => {
    for (const q of bank.CONVERSATION) {
      expect(q.stimulus).toMatch(/^(Man|Woman): /);
      expect(segments(q.stimulus!, q.prompt).length).toBeGreaterThanOrEqual(3);
    }
    for (const q of bank.PASSAGE) expect(q.stimulus).not.toMatch(/\b(Man|Woman):/);
  });
});
