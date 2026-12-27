import { expect, it } from "vitest";
import { segments } from "@/lib/english/script";

it("gives each speaker a voice and keeps the question last", () => {
  const s = segments("Man: Hi there. Woman: Hello.", "Who spoke first?");
  expect(s.map((x) => x.text)).toEqual(["Hi there.", "Hello.", "Who spoke first?"]);
  expect(s[0]!.voice).not.toBe(s[1]!.voice);
  expect(segments("A short talk.", "Why?")).toHaveLength(2);
});
