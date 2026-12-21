import { describe, expect, it } from "vitest";
import { normalizeTimezone } from "@/lib/ai/services/timezone";

describe("normalizeTimezone", () => {
  it("keeps a valid IANA timezone", () => {
    expect(normalizeTimezone("Asia/Kolkata")).toBe("Asia/Kolkata");
  });

  it("falls back to UTC for missing or empty values", () => {
    expect(normalizeTimezone(undefined)).toBe("UTC");
    expect(normalizeTimezone("")).toBe("UTC");
  });

  it("falls back to UTC for invalid timezones", () => {
    expect(normalizeTimezone("Mars/Phobos")).toBe("UTC");
  });
});
