import { expect, it } from "vitest";
import { buildReport, scoreTask, WEIGHTS } from "@/lib/english/scoring";

it("computes scores from rubric weights", () => {
  for (const w of Object.values(WEIGHTS)) expect(Object.values(w).reduce((a, b) => a + b, 0)).toBe(100);
  const a = scoreTask("SENTENCE_REPETITION", { accuracy: 100, pronunciation: 60, fluency: 80 });
  expect(a.total).toBe(85);
  expect(scoreTask("OPEN_OPINION", { content: 0, pronunciation: 90 }).total).toBe(0);
  expect(scoreTask("SENTENCE_REPETITION", { accuracy: 80, pronunciation: null, fluency: null }).total).toBe(80);
  expect(scoreTask("READING", { accuracy: 100, pronunciation: null, fluency: 50 }).total).toBe(83);
  const report = buildReport([{ task: "SENTENCE_REPETITION", ...a }, { task: "SHORT_ANSWER", ...scoreTask("SHORT_ANSWER", {}) }]);
  expect(report.overall).toBe(43);
  expect(report.dimensions).toMatchObject({ listening: 50, grammar: null });
});
