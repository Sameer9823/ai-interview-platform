import { getCurrent } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { MockInterviewDashboardClient } from "@/components/mock-interview/mock-interview-dashboard-client";

export const metadata = { title: "Interviews" };

export default async function MockInterviewsPage() {
  const { session, record } = await getCurrent();
  if (!session || !record) redirect("/sign-in");

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Voice interviews</p>
          <h1>Your interviews</h1>
          <p>Practice out loud, then review a scorecard of what to improve.</p>
        </div>
      </header>
      <MockInterviewDashboardClient />
    </div>
  );
}
