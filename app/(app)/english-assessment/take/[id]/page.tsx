import { notFound } from "next/navigation";
import { db } from "@/lib/db/client";
import { startAttempt } from "@/features/english-actions";
import { DeviceCheck } from "@/components/english/device-check";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await db.englishAssessment.findFirst({ where: { id, status: "PUBLISHED" } });
  if (!a) notFound();
  return (
    <div className="sx">
      <header className="sx-head">
        <div>
          <h1>{a.title}</h1>
          <p>Use a quiet room and headphones. Each question plays once. After a beep you speak, and a second beep ends your answer. The next question then starts by itself. You cannot replay a question or record an answer again.</p>
        </div>
      </header>
      <DeviceCheck />
      <form action={startAttempt.bind(null, id)} className="sx-card">
        <label>
          <input type="checkbox" name="consent" required /> I agree to my voice being recorded, stored for up to 90 days and processed for scoring.
        </label>
        <button className="btn">Start assessment</button>
      </form>
    </div>
  );
}
