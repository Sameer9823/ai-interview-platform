import Link from "next/link";
import { DIFFICULTY_LABELS, MODE_LABELS, STATUS_LABELS } from "./labels";

export interface Run {
  id: string;
  mode: string;
  targetRole: string | null;
  status: string;
  difficulty?: string | null;
  durationMinutes?: number | null;
  createdAt: string;
  score: number | null;
  questionsAnswered: number;
  totalQuestions: number;
}

export const TONE: Record<string, string> = {
  COMPLETED: "good",
  EVALUATING: "info",
  IN_PROGRESS: "info",
  READY: "info",
  EXPIRED: "warn",
  CANCELLED: "warn",
};

export const isOpenRun = (r: Run) => r.status === "READY" || r.status === "IN_PROGRESS";

export function runHref(r: Run): string | null {
  if (isOpenRun(r)) return `/mock-interviews/${r.id}`;
  if (r.status === "COMPLETED" || r.status === "EVALUATING") return `/mock-interviews/${r.id}/results`;
  return null;
}

export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

function RunBody({ r }: { r: Run }) {
  return (
    <>
      <div>
        <div className="run-title">{r.targetRole || "Practice interview"}</div>
        <div className="run-meta">
          <span className="chip" data-tone={TONE[r.status]}>
            {STATUS_LABELS[r.status] ?? r.status}
          </span>
          <span>{MODE_LABELS[r.mode] ?? r.mode}</span>
          {r.difficulty && <span>{DIFFICULTY_LABELS[r.difficulty] ?? r.difficulty}</span>}
          <span>{fmtDate(r.createdAt)}</span>
        </div>
      </div>
      <div className="run-score">
        {r.score !== null ? (
          <>
            {Math.round(r.score)}
            <small>out of 100</small>
          </>
        ) : isOpenRun(r) ? (
          <small>{r.status === "READY" ? "Not started" : "Resume"}</small>
        ) : (
          <small>{r.questionsAnswered} answered</small>
        )}
      </div>
    </>
  );
}

export function RunList({ runs }: { runs: Run[] }) {
  return (
    <ul className="runs stagger">
      {runs.map((r, i) => {
        const href = runHref(r);
        const style = { "--i": i } as React.CSSProperties;
        return (
          <li key={r.id} style={style}>
            {href ? (
              <Link className="run" href={href}>
                <RunBody r={r} />
              </Link>
            ) : (
              <div className="run">
                <RunBody r={r} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
