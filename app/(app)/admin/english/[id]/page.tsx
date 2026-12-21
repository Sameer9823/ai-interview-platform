import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/guard";
import { db } from "@/lib/db/client";
import { addQuestion, deleteQuestion, publishAssessment } from "@/features/english-actions";
import { TASK_TYPES } from "@/lib/english/validation";
import { InlineError } from "@/components/ui/states";

export const metadata = { title: "Edit assessment" };

const label = (t: string) => t.toLowerCase().replaceAll("_", " ");

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  if ((await requireUser("/admin")).platformRole !== "ADMIN") notFound();
  const { id } = await params;
  const { error } = await searchParams;
  const a = await db.englishAssessment.findUnique({
    where: { id },
    include: { sections: { include: { questions: { orderBy: { createdAt: "asc" } } } } },
  });
  if (!a) notFound();
  const draft = a.status === "DRAFT";
  return (
    <div className="sx">
      <header className="sx-head">
        <div>
          <h1>{a.title}</h1>
          <p>{label(a.status)}</p>
        </div>
        {draft && a.sections.some((s) => s.questions.length) && (
          <form action={publishAssessment.bind(null, id)}>
            <button className="btn">Publish (locks questions)</button>
          </form>
        )}
      </header>
      {error && <InlineError title={error} />}
      {a.sections.map((s) => (
        <section key={s.id} className="sx-card">
          <h2>{label(s.taskType)}</h2>
          <p className="mut">
            {s.prepSeconds}s to prepare, {s.responseSeconds}s to answer
          </p>
          <ul>
            {s.questions.map((q) => (
              <li key={q.id}>
                {q.prompt}
                {draft && (
                  <form action={deleteQuestion.bind(null, id, q.id)}>
                    <button className="btn o">Delete</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {draft && (
        <form action={addQuestion.bind(null, id)} className="sx-card">
          <h2>Add question</h2>
          <div className="field">
            <label htmlFor="taskType">Task type</label>
            <select id="taskType" name="taskType">
              {TASK_TYPES.map((t) => (
                <option key={t} value={t}>{label(t)}</option>
              ))}
            </select>
          </div>
          {[
            ["stimulus", "Audio script (conversation, passage or story; for sentence builds, three phrases separated by ' / ')"],
            ["prompt", "Question or sentence (for reading, the text to read aloud)"],
            ["referenceAnswer", "Expected answer"],
          ].map(([name, text]) => (
            <div key={name} className="field">
              <label htmlFor={name}>{text}</label>
              <textarea id={name} name={name} maxLength={4000} required={name === "prompt"} />
            </div>
          ))}
          <div className="field">
            <label htmlFor="prepSeconds">Preparation seconds (applies to the whole section)</label>
            <input id="prepSeconds" name="prepSeconds" type="number" min={0} max={300} defaultValue={0} required />
          </div>
          <div className="field">
            <label htmlFor="responseSeconds">Answer seconds (applies to the whole section)</label>
            <input id="responseSeconds" name="responseSeconds" type="number" min={3} max={600} defaultValue={30} required />
          </div>
          <div className="field">
            <label htmlFor="drawCount">Questions drawn from this task per test (blank keeps the current setting; blank on a new task uses all)</label>
            <input id="drawCount" name="drawCount" type="number" min={1} max={100} />
          </div>
          <button className="btn">Add question</button>
        </form>
      )}
    </div>
  );
}
