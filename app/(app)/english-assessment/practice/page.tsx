import { startPractice } from "@/features/english-actions";
import { PRACTICE_ITEMS } from "@/lib/english/draw";
import { TASKS } from "@/lib/english/tasks";

export const metadata = { title: "Practice tests" };

export default function PracticeTestsPage() {
  return (
    <div className="sx">
      <header className="sx-head">
        <div>
          <h1>Practice tests</h1>
          <p>Practise one task by voice, {PRACTICE_ITEMS} questions at a time, before you take the full test. Each practice draws new questions.</p>
        </div>
        <form action={startPractice.bind(null, null)}>
          <button className="btn">Take the full test</button>
        </form>
      </header>
      <ul className="ea-grid">
        {TASKS.map((t, i) => (
          <li key={t.key} className="ea-task">
            <span className="ea-tag">Task {i + 1}</span>
            <h2>{t.name}</h2>
            <p>{t.how}</p>
            <p className="sm">Measures: {t.measures.toLowerCase()}</p>
            <form action={startPractice.bind(null, t.key)}>
              <button className="btn o">Practice {t.name.toLowerCase()}</button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
