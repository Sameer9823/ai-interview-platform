import { describe, expect, it } from "vitest";
import { createTranscriptionProvider, resolveTranscriptionApiKey } from "@/lib/voice/transcription-service";

describe("resolveTranscriptionApiKey", () => {
  it("suppresses keys for BROWSER_NATIVE", () => {
    expect(resolveTranscriptionApiKey("BROWSER_NATIVE", "secret")).toBeUndefined();
  });

  it("supports BROWSER_NATIVE in the provider factory", () => {
    expect(() => createTranscriptionProvider("BROWSER_NATIVE", "secret")).not.toThrow();
  });

  it("passes keys for server providers", () => {
    expect(resolveTranscriptionApiKey("OPENAI_WHISPER", "secret")).toBe("secret");
    expect(resolveTranscriptionApiKey("DEEPGRAM", "secret")).toBe("secret");
    expect(resolveTranscriptionApiKey("ASSEMBLYAI", "secret")).toBe("secret");
  });
});
