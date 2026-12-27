import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/guard";
import { db } from "@/lib/db/client";
import { createAssessment } from "@/features/english-actions";
import { TextField } from "@/components/ui/field";

export const metadata = { title: "English assessments" };

export default async function Page() {
  if ((await requireUser("/admin")).platformRole !== "ADMIN") notFound();
  const list = await db.englishAssessment.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div className="sx">
      <header className="sx-head">
        <h1>English assessments</h1>
      </header>
      <Link className="btn o" href="/admin/english/attempts">
        Attempts and costs
      </Link>
      <form action={createAssessment} className="sx-card">
        <TextField id="title" label="New assessment title" required maxLength={120} />
        <button className="btn">Create</button>
      </form>
      <ul>
        {list.map((a) => (
          <li key={a.id}>
            <Link href={`/admin/english/${a.id}`}>{a.title}</Link> <span className="mut">{a.status.toLowerCase()}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
