import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/session", () => ({
  getCurrent: vi.fn(async () => ({ session: { id: "user1" }, record: { id: "user1" } })),
}));
vi.mock("@/lib/db/client", () => ({
  db: {
    mockInterviewSession: { findFirst: vi.fn() },
    voiceCapture: { findUnique: vi.fn() },
  },
}));
vi.mock("@/lib/voice/consent-service", () => ({
  recordVoiceUsage: vi.fn(),
  hasValidConsent: vi.fn(async () => true),
}));
vi.mock("@/lib/ai/services/usage-manager", () => ({
  checkUsageLimit: vi.fn(async () => ({ allowed: true })),
}));

import { POST } from "@/app/api/mock-interviews/voice/transcribe/route";
import { db } from "@/lib/db/client";

const findFirst = db.mockInterviewSession.findFirst as unknown as ReturnType<typeof vi.fn>;

function makeForm() {
  const fd = new FormData();
  fd.append("audio", new Blob([new Uint8Array(16)], { type: "audio/webm" }), "a.webm");
  fd.append("captureId", "cap1");
  fd.append("questionId", "q1");
  fd.append("sessionId", "s1");
  return fd;
}

describe("voice/transcribe ownership", () => {
  beforeEach(() => {
    findFirst.mockReset();
  });

  it("returns 404 when the session does not belong to the caller", async () => {
    findFirst.mockResolvedValue(null);
    const res = await POST(new Request("http://x/api/mock-interviews/voice/transcribe", { method: "POST", body: makeForm() }));
    expect(res.status).toBe(404);
  });
});