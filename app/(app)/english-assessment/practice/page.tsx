import { startSamplePractice } from "@/features/english-actions";
import { TASKS } from "@/lib/english/tasks";

export const metadata = { title: "Practice tests" };

export default function PracticeTestsPage() {
  return (
    <div className="sx">
      <header className="sx-head">
        <div>
          <h1>Practice tests</h1>
          <p>Take the voice practice test now (37 questions, about 20 minutes), or read one sample of each task below. You will hear each prompt and answer aloud.</p>
        </div>
      </header>
      <form action={startSamplePractice}>
        <button className="btn">Start voice practice test</button>
      </form>
      <ol style={{ display: "grid", gap: 12, listStyle: "none", padding: 0 }}>
        {TASKS.map((t) => (
          <li key={t.name} className="sx-card">
            <h2>{t.name}</h2>
            <p>{t.sample}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
