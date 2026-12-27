import { expect, it } from "vitest";
import { fluency, windows, wordErrorRate } from "@/lib/english/metrics";

it("measures repetition accuracy, pauses and clip windows", () => {
  expect(wordErrorRate("The meeting moved.", "the meeting moved")).toBe(0);
  expect(wordErrorRate("the meeting moved", "the moved")).toBeCloseTo(1 / 3);
  expect(wordErrorRate("hello there", "")).toBe(1);
  const words = [{ word: "um", start: 0, end: 1 }, { word: "yes", start: 30, end: 31 }];
  expect(fluency(words)).toMatchObject({ longPauses: 1, fillers: 1 });
  expect(windows(words)).toHaveLength(2);
});
