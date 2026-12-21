import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db/client", () => ({
  db: {
    mockInterviewSession: { findFirst: vi.fn() },
    mockInterviewQuestion: { findFirst: vi.fn() },
    mockInterviewAnswer: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  },
}));

import { submitMockInterviewAnswer } from "@/lib/ai/services/mock-interview-orchestrator";
import { db } from "@/lib/db/client";

const sessionFind = db.mockInterviewSession.findFirst as unknown as ReturnType<typeof vi.fn>;
const questionFind = db.mockInterviewQuestion.findFirst as unknown as ReturnType<typeof vi.fn>;
const answerFindFirst = db.mockInterviewAnswer.findFirst as unknown as ReturnType<typeof vi.fn>;
const answerCount = db.mockInterviewAnswer.count as unknown as ReturnType<typeof vi.fn>;
const answerCreate = db.mockInterviewAnswer.create as unknown as ReturnType<typeof vi.fn>;
const answerUpdate = db.mockInterviewAnswer.update as unknown as ReturnType<typeof vi.fn>;

describe("submitMockInterviewAnswer guards", () => {
  beforeEach(() => {
    sessionFind.mockReset();
    questionFind.mockReset();
    answerFindFirst.mockReset();
    answerCount.mockReset();
    answerCreate.mockReset();
    answerUpdate.mockReset();
    answerCount.mockResolvedValue(0);
    questionFind.mockResolvedValue({ id: "q1", sequenceNumber: 1 });
  });

  it("rejects when the session has expired (server side)", async () => {
    sessionFind.mockResolvedValue({ id: "s1", status: "IN_PROGRESS", expiresAt: new Date(Date.now() - 1000), questions: [] });
    await expect(submitMockInterviewAnswer("s1", "user1", "q1", "hi")).rejects.toThrow(/expired/i);
    expect(answerCreate).not.toHaveBeenCalled();
  });

  it("returns the existing answer instead of inserting a duplicate", async () => {
    sessionFind.mockResolvedValue({ id: "s1", status: "IN_PROGRESS", expiresAt: null, questions: [] });
    const existing = { id: "a1", status: "SUBMITTED" };
    answerFindFirst.mockResolvedValue(existing);
    answerUpdate.mockResolvedValue(existing);
    const result = await submitMockInterviewAnswer("s1", "user1", "q1", "hi");
    expect(result).toBe(existing);
    expect(answerCreate).not.toHaveBeenCalled();
  });
});