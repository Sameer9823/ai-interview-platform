import { describe, expect, it } from "vitest";
import { fill } from "@/lib/ai/prompts-base";

describe("fill", () => {
  it("inserts values containing dollar patterns verbatim", () => {
    const answer = "cost is $' and $$5 and $& and $1";
    const out = fill("Answer: ${answer}", { "${answer}": answer });
    expect(out).toBe(`Answer: ${answer}`);
  });

  it("replaces every occurrence of a key", () => {
    expect(fill("${a}/${a}/${a}", { "${a}": "x" })).toBe("x/x/x");
  });

  it("leaves unknown placeholders untouched", () => {
    expect(fill("${a} ${b}", { "${a}": "1" })).toBe("1 ${b}");
  });
});