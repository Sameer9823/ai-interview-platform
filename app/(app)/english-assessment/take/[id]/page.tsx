import { notFound } from "next/navigation";
import { db } from "@/lib/db/client";
import { startAttempt } from "@/features/english-actions";
import { DeviceCheck } from "@/components/english/device-check";
import { PRACTICE_ITEMS } from "@/lib/english/draw";
import { TASKS } from "@/lib/english/tasks";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ section?: string }> }) {
  const { id } = await params;
  const { section } = await searchParams;
  const a = await db.englishAssessment.findFirst({ where: { id, status: "PUBLISHED" } });
  if (!a) notFound();
  const only = TASKS.find((t) => t.key === section);
  const shown = only ? [only] : TASKS;
  return (
    <div className="sx">
      <header className="sx-head">
        <div>
          <h1>{only ? `Practice: ${only.name}` : a.title}</h1>
          <p>
            {only ? `${PRACTICE_ITEMS} new questions.` : "A mix of tasks."} Use headphones in a quiet room. Each question plays once. After a beep you speak, and the next question starts when you finish. You cannot replay a question or record an answer again.
          </p>
        </div>
      </header>
      <ul className="ea-grid">
        {shown.map((t) => (
          <li key={t.key} className="ea-task">
            <h2>{t.name}</h2>
            <p>{t.how}</p>
          </li>
        ))}
      </ul>
      <DeviceCheck />
      <form action={startAttempt.bind(null, id)} className="ea-panel">
        {only && <input type="hidden" name="taskType" value={only.key} />}
        <fieldset className="ea-pills" style={{ border: 0, padding: 0 }}>
          <legend className="mut" style={{ marginBottom: 8 }}>Accent for the spoken questions</legend>
          <label><input type="radio" name="accent" value="US" defaultChecked /> US English</label>
          <label><input type="radio" name="accent" value="UK" /> UK English</label>
        </fieldset>
        <label>
          <input type="checkbox" name="consent" required /> I agree to my voice being recorded, stored for up to 90 days and processed for scoring by OpenAI (speech to text) and, if enabled, Microsoft Azure (pronunciation).
        </label>
        <button className="btn lg">{only ? "Start practice" : "Start the test"}</button>
      </form>
    </div>
  );
}
