import { getCurrent } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { VoiceInterviewRoomClient } from "@/components/mock-interview/voice-interview-room-client";
import { RealtimeInterviewRoomClient } from "@/components/mock-interview/realtime-interview-room-client";

function getAvatarMode(): "off" | "livekit" {
  const mode = (process.env.AVATAR_MODE ?? process.env.NEXT_PUBLIC_AVATAR_MODE ?? "off").trim().toLowerCase();
  if (mode !== "livekit") return "off";
  const url = (process.env.LIVEKIT_URL ?? "").trim();
  const key = (process.env.LIVEKIT_API_KEY ?? "").trim();
  const secret = (process.env.LIVEKIT_API_SECRET ?? "").trim();
  const ingestSecret = (process.env.AVATAR_INGEST_SECRET ?? "").trim();
  if (!url || !key || !secret || !ingestSecret) return "off";
  return "livekit";
}

export default async function MockInterviewRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { session, record } = await getCurrent();
  if (!session || !record) redirect("/sign-in");

  const { id } = await params;
  const hasRealtimeKey = !!process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== "replace-me";
  const avatarMode = getAvatarMode();

  return (
    <div>
      {hasRealtimeKey ? (
        <RealtimeInterviewRoomClient sessionId={id} userId={record.id} mode={avatarMode} />
      ) : (
        <VoiceInterviewRoomClient sessionId={id} userId={record.id} />
      )}
    </div>
  );
}