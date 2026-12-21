import { expect, it } from "vitest";
import { isLate, orderedQuestions } from "@/lib/english/attempt";

it("orders by task type and enforces the question deadline", () => {
  const q = { createdAt: new Date(0) };
  const limits = { prepSeconds: 0, responseSeconds: 30, questions: [q] };
  expect(orderedQuestions([{ ...limits, taskType: "OPEN_OPINION" }, { ...limits, taskType: "SHORT_ANSWER" }]).map((s) => s.taskType)).toEqual(["SHORT_ANSWER", "OPEN_OPINION"]);
  expect(isLate(new Date(0), limits, new Date(150_000))).toBe(false);
  expect(isLate(new Date(0), limits, new Date(151_000))).toBe(true);
});
