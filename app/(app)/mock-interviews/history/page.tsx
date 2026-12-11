import Link from "next/link";
import { getCurrent } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { Icon } from "@/components/ui/icons";
import { MockInterviewHistoryClient } from "@/components/mock-interview/mock-interview-history-client";

export const metadata = { title: "Interview history" };

export default async function MockInterviewHistoryPage() {
  const { session, record } = await getCurrent();
  if (!session || !record) redirect("/sign-in");

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <Link className="back-link" href="/mock-interviews">
            <Icon name="arrow-left" size={16} />
            Back to interviews
          </Link>
          <h1>Interview history</h1>
          <p>Every interview you have started, newest first.</p>
        </div>
        <Link className="btn" href="/mock-interviews/new">
          <Icon name="plus" size={20} />
          New interview
        </Link>
      </header>
      <MockInterviewHistoryClient />
    </div>
  );
}
