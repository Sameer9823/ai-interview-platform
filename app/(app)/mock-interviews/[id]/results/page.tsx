import { getCurrent } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { MockInterviewResultsClient } from "@/components/mock-interview/mock-interview-results-client";

export const metadata = { title: "Interview results" };

export default async function MockInterviewResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { session, record } = await getCurrent();
  if (!session || !record) redirect("/sign-in");

  const { id } = await params;

  return (
    <div className="page">
      <MockInterviewResultsClient sessionId={id} />
    </div>
  );
}
