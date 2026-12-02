import { getCurrent } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { VoiceInterviewRoomClient } from "@/components/mock-interview/voice-interview-room-client";
import { RealtimeInterviewRoomClient } from "@/components/mock-interview/realtime-interview-room-client";

export default async function MockInterviewRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { session, record } = await getCurrent();
  if (!session || !record) redirect("/sign-in");

  const { id } = await params;
  const hasRealtimeKey = !!process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== "replace-me";

  return (
    <div style={{ maxWidth: "72rem", margin: "0 auto", padding: "0" }}>
      {hasRealtimeKey ? (
        <RealtimeInterviewRoomClient sessionId={id} userId={record.id} />
      ) : (
        <VoiceInterviewRoomClient sessionId={id} userId={record.id} />
      )}
    </div>
  );
}