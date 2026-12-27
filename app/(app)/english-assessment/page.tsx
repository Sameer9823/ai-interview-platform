import { startSamplePractice } from "@/features/english-actions";
import Link from "next/link";
import { db } from "@/lib/db/client";
import { TASKS } from "@/lib/english/tasks";

export const metadata = { title: "English assessment" };

export default async function EnglishAssessmentPage() {
  const open = await db.englishAssessment.findMany({ where: { status: "PUBLISHED" }, orderBy: { createdAt: "desc" }, take: 50 });
  return (
    <div className="sx">
      <header className="sx-head">
        <div>
          <h1>English assessment</h1>
          <p>An audio-first check of your spoken and listening English across six task types.</p>
        </div>
        <Link className="btn" href="/english-assessment/practice">
          View sample questions
        </Link>
      </header>
      <form action={startSamplePractice}>
        <button className="btn">Start voice practice test</button>
      </form>
      {open.map((a) => (
        <Link key={a.id} className="btn o" href={`/english-assessment/take/${a.id}`}>
          Start: {a.title}
        </Link>
      ))}
      <ul style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", listStyle: "none", padding: 0 }}>
        {TASKS.map((t) => (
          <li key={t.name} className="sx-card">
            <h2>{t.name}</h2>
            <p className="mut">{t.measures}</p>
          </li>
        ))}
      </ul>
      <p className="sm mut">This is an independent InterviewPilot assessment. It is not affiliated with or certified by Pearson or Versant.</p>
    </div>
  );
}
