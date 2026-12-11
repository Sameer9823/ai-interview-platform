import Link from "next/link";
import { getCurrent } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { Icon } from "@/components/ui/icons";
import { MockInterviewConfigClient } from "@/components/mock-interview/mock-interview-config-client";

export const metadata = { title: "New interview" };

export default async function NewMockInterviewPage() {
  const { session, record } = await getCurrent();
  if (!session || !record) redirect("/sign-in");

  return (
    <div className="page narrow">
      <header className="page-head">
        <div>
          <Link className="back-link" href="/mock-interviews">
            <Icon name="arrow-left" size={16} />
            Back to interviews
          </Link>
          <h1>New interview</h1>
          <p>Tell us the role and the round. You can start talking as soon as it is created.</p>
        </div>
      </header>
      <MockInterviewConfigClient />
    </div>
  );
}
