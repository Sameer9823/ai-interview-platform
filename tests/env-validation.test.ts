import { afterEach, describe, expect, it, vi } from "vitest";
import { validateEnv } from "@/lib/env-validation";
import { register } from "@/instrumentation";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("validateEnv", () => {
  it("accepts a complete environment", () => {
    vi.stubEnv("DATABASE_URL", "postgresql://example.com/db");
    vi.stubEnv("AUTH_SECRET", "secret");
    expect(validateEnv()).toEqual({ success: true, errors: [] });
  });

  it("reports every missing variable", () => {
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("AUTH_SECRET", "");
    expect(validateEnv()).toEqual({
      success: false,
      errors: ["DATABASE_URL is required", "AUTH_SECRET is required"],
    });
  });
});

describe("instrumentation register", () => {
  it("throws when required env is missing", () => {
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("AUTH_SECRET", "");
    expect(() => register()).toThrow("Invalid environment");
  });
});
