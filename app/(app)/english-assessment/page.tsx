import Link from "next/link";
import { db } from "@/lib/db/client";
import { startPractice } from "@/features/english-actions";
import { TASKS } from "@/lib/english/tasks";
import { SAMPLE_TITLE } from "@/lib/english/sample";

export const metadata = { title: "English assessment" };

export default async function EnglishAssessmentPage() {
  const more = await db.englishAssessment.findMany({ where: { status: "PUBLISHED", title: { not: SAMPLE_TITLE } }, orderBy: { createdAt: "desc" }, take: 20 });
  return (
    <div className="sx">
      <section className="ea-hero">
        <p className="ea-kicker">Speaking and listening</p>
        <h1>Test your spoken English</h1>
        <p>Listen, speak and get a score report. The whole test is audio, and each question gives you something new to answer.</p>
        <div className="ea-actions">
          <form action={startPractice.bind(null, null)}>
            <button className="btn lg">Start the full test</button>
          </form>
          <Link className="btn o lg" href="/english-assessment/practice">
            Practice one task first
          </Link>
        </div>
        <p className="ea-note">About 50 questions, about 25 minutes. Choose a US or UK accent before you start.</p>
      </section>
      <ol className="ea-steps">
        <li>Check your sound<span>Test your speaker and microphone</span></li>
        <li>Listen<span>Every question plays once</span></li>
        <li>Speak<span>A beep tells you when to start</span></li>
        <li>Get your report<span>Scores, corrections and tips</span></li>
      </ol>
      <ul className="ea-grid">
        {TASKS.map((t, i) => (
          <li key={t.key} className="ea-task">
            <span className="ea-tag">Task {i + 1}</span>
            <h2>{t.name}</h2>
            <p>{t.how}</p>
          </li>
        ))}
      </ul>
      {more.map((a) => (
        <Link key={a.id} className="btn o" href={`/english-assessment/take/${a.id}`}>
          Start: {a.title}
        </Link>
      ))}
      <p className="sm mut">This is an independent InterviewPilot assessment. It is not affiliated with or certified by Pearson or Versant. Scores are practice scores.</p>
    </div>
  );
}
