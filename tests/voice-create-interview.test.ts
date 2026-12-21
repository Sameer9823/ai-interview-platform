import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createMockInterview: vi.fn(),
  voiceSessionCreate: vi.fn(),
}));

vi.mock("@/lib/ai/services/mock-interview-orchestrator", () => ({ createMockInterview: mocks.createMockInterview }));
vi.mock("@/lib/ai/samai-service", () => ({
  getAiClient: vi.fn(),
  generateStructured: vi.fn(),
  generateText: vi.fn(),
}));
vi.mock("@/lib/db/client", () => ({ db: { voiceSession: { create: mocks.voiceSessionCreate } } }));

import { createVoiceInterview } from "@/lib/voice/voice-interview-orchestrator";

describe("createVoiceInterview", () => {
  beforeEach(() => {
    mocks.createMockInterview.mockReset();
    mocks.voiceSessionCreate.mockReset();
    mocks.createMockInterview.mockResolvedValue({ id: "mock_1" });
    mocks.voiceSessionCreate.mockResolvedValue({ id: "voice_1", sessionId: "mock_1" });
  });

  it("links the voice session to the created mock session with browser defaults", async () => {
    const result = await createVoiceInterview({
      userId: "user_1",
      mode: "MOCK",
      durationMinutes: 30,
      questionCount: 5,
      topics: ["algorithms"],
      skills: ["typescript"],
      feedbackMode: "DETAILED",
      interviewStyle: "STANDARD",
      difficulty: "INTERMEDIATE",
      voiceMode: "HYBRID",
    });

    expect(mocks.createMockInterview).toHaveBeenCalledWith(expect.objectContaining({ userId: "user_1", questionCount: 5 }));
    expect(mocks.voiceSessionCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        sessionId: "mock_1",
        voiceMode: "HYBRID",
        voiceProvider: "BROWSER_NATIVE",
        transcriptionProvider: "BROWSER_NATIVE",
        language: "en-US",
        processingStatus: "IDLE",
      }),
    });
    expect(result.mockSession.id).toBe("mock_1");
    expect(result.voiceSession.sessionId).toBe("mock_1");
  });
});
