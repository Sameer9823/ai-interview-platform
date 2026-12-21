import { db } from "@/lib/db/client";
import { MockInterviewStatus } from "@prisma/client";

export interface InterviewSessionWithRelations {
  id: string;
  userId: string;
  status: MockInterviewStatus;
  voiceSession: { id: string } | null;
  realtimeTurns: Array<{ seq: number; role: string; text: string; interrupted: boolean }>;
  expiresAt: Date | null;
  durationMinutes: number;
  jobDescriptionSnapshot: { text: string } | null;
  interviewPlan: unknown;
  targetRole: string | null;
  careerLevel: string | null;
  difficulty: string;
  questionCount: number;
  interviewStyle: string;
}

export async function loadInterviewSession(sessionId: string, userId: string): Promise<InterviewSessionWithRelations | null> {
  return db.mockInterviewSession.findFirst({
    where: { id: sessionId, userId },
    include: { voiceSession: true, realtimeTurns: { orderBy: { seq: "asc" } } },
  }) as Promise<InterviewSessionWithRelations | null>;
}

export function isReadyOrInProgress(status: MockInterviewStatus) {
  return status === MockInterviewStatus.READY || status === MockInterviewStatus.IN_PROGRESS;
}

export async function validateRealtimeSessionAccess(sessionId: string, userId: string): Promise<{ session: InterviewSessionWithRelations; error?: { code: string; message: string; status: number } }> {
  const session = await loadInterviewSession(sessionId, userId);
  if (!session) return { session: null as any, error: { code: "not_found", message: "Interview session not found", status: 404 } };
  if (!isReadyOrInProgress(session.status)) return { session: null as any, error: { code: "invalid_state", message: `Cannot start realtime: session is ${session.status}`, status: 409 } };
  if (!session.voiceSession) return { session: null as any, error: { code: "no_voice", message: "Voice session not enabled", status: 400 } };

  const consent = await db.voiceConsentLog.findFirst({
    where: { userId, accepted: true },
    orderBy: { createdAt: "desc" },
  });
  if (!consent) return { session: null as any, error: { code: "consent_required", message: "Voice consent required before recording", status: 403 } };

  if (session.expiresAt && session.expiresAt.getTime() < Date.now()) {
    session.expiresAt = new Date(Date.now() + (session.durationMinutes || 30) * 60 * 1000 + 5 * 60 * 1000);
    await db.mockInterviewSession.update({ where: { id: session.id }, data: { expiresAt: session.expiresAt } });
  }

  return { session };
}
