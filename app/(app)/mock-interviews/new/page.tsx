import Link from "next/link";
import { getCurrent } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { MockInterviewConfigClient } from "@/components/mock-interview/mock-interview-config-client";

export default async function NewMockInterviewPage() {
  const { session, record } = await getCurrent();
  if (!session || !record) redirect("/sign-in");

  return (
    <div style={{ maxWidth: "64rem", margin: "0 auto", padding: "24px 16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <Link href="/mock-interviews" style={{ textDecoration: "none", color: "var(--color-primary)", marginBottom: 8, display: "inline-block" }}>
            ← Back to Dashboard
          </Link>
          <h1>New Mock Interview</h1>
          <p className="mut" style={{ marginTop: 8 }}>Configure and start a personalized voice interview.</p>
        </div>
      </div>
      <MockInterviewConfigClient companies={[]} resumes={[]} careerStage={record.careerStage} />
    </div>
  );
}