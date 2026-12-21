import { describe, expect, it } from "vitest";
import { countFillerWords } from "@/lib/voice/filler-words";

describe("countFillerWords", () => {
  it("counts single word fillers with token boundaries", () => {
    expect(countFillerWords("um, uh, and er").count).toBe(3);
    expect(countFillerWords("This is so cool").count).toBe(1);
    expect(countFillerWords("also some").count).toBe(0);
    expect(countFillerWords("soap").count).toBe(0);
  });

  it("counts the you know phrase once", () => {
    expect(countFillerWords("You know what I mean?").count).toBe(1);
  });

  it("handles curly quotes and quoted fillers", () => {
    expect(countFillerWords("\u2018Um,\u2019 he said").count).toBe(1);
    expect(countFillerWords("y\u2019know").count).toBe(1);
  });

  it("does not split hyphenated compounds into filler words", () => {
    expect(countFillerWords("a well-known fact").count).toBe(0);
  });

  it("returns the detected forms", () => {
    expect(countFillerWords("um, you know")).toEqual({ count: 2, detected: ["um", "you know"] });
  });
});
