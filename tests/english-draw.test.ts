import { expect, it } from "vitest";
import { drawQuestions } from "@/lib/english/draw";

const q = (id: string, stimulus: string | null = null, prompt = id) => ({ id, stimulus, prompt, createdAt: new Date(0) });

it("prefers unseen questions and keeps shared scripts together", () => {
  const short = { taskType: "SHORT_ANSWER" as const, drawCount: 2, questions: [q("a"), q("b"), q("c")] };
  expect(drawQuestions([short], new Set(["a"]), null)).not.toContain("a");
  const talk = { taskType: "CONVERSATION" as const, drawCount: 1, questions: [q("x1", "talk"), q("x2", "talk"), q("y1", "other")] };
  const ids = drawQuestions([talk], new Set(), null);
  expect([["x1", "x2"], ["y1"]]).toContainEqual(ids);
  expect(drawQuestions([short, talk], new Set(), "CONVERSATION").every((id) => /^[xy]/.test(id))).toBe(true);
  expect(drawQuestions([{ ...short, drawCount: null, questions: ["a", "b", "c", "d", "e"].map((id) => q(id)) }], new Set(), "SHORT_ANSWER")).toHaveLength(3);
});
