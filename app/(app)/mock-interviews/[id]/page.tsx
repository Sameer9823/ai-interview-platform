import { getCurrent } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { VoiceInterviewRoomClient } from "@/components/mock-interview/voice-interview-room-client";

export default async function MockInterviewRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { session, record } = await getCurrent();
  if (!session || !record) redirect("/sign-in");

  const { id } = await params;

  return (
    <div style={{ maxWidth: "72rem", margin: "0 auto", padding: "0" }}>
      <VoiceInterviewRoomClient sessionId={id} userId={record.id} />
    </div>
  );
}