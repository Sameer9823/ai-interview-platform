import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/icons";
import { LineChart } from "@/components/ui/charts";
import type { DashboardData, DashRun } from "@/lib/dashboard/summary";
import { MODE_LABELS, STATUS_LABELS } from "./labels";
import { TONE, fmtDate, isOpenRun, runHref } from "./run-list";

export const fmtMinutes = (n: number) => (n < 60 ? `${n} min` : `${Math.floor(n / 60)} h ${n % 60} min`);
const scoreTone = (n: number) => (n >= 70 ? "good" : n >= 50 ? "warn" : "bad");

function Kpi({ icon, label, value, hint }: { icon: IconName; label: string; value: string; hint: string }) {
  return (
    <div className="sx-card sx-kpi">
      <div className="sx-kpi-top">
        <span>{label}</span>
        <span className="sx-ico">
          <Icon name={icon} size={20} />
        </span>
      </div>
      <strong>{value}</strong>
      <small>{hint}</small>
    </div>
  );
}

function Continue({ run }: { run: DashRun | null }) {
  if (!run)
    return (
      <section className="sx-card" aria-labelledby="sx-continue">
        <div className="sx-card-head">
          <h2 id="sx-continue">Continue interview</h2>
        </div>
        <p className="sx-empty-note">Nothing in progress. Start a new round whenever you are ready.</p>
        <Link className="btn o" href="/mock-interviews/new">
          <Icon name="plus" size={20} />
          New interview
        </Link>
      </section>
    );
  const pct = run.totalQuestions > 0 ? Math.round((run.questionsAnswered / run.totalQuestions) * 100) : 0;
  return (
    <section className="sx-card" aria-labelledby="sx-continue">
      <div className="sx-card-head">
        <h2 id="sx-continue">Continue interview</h2>
        <span className="chip" data-tone={TONE[run.status]}>
          {STATUS_LABELS[run.status] ?? run.status}
        </span>
      </div>
      <p className="sx-continue-title">{run.targetRole || "Practice interview"}</p>
      <p className="sx-hint">{MODE_LABELS[run.mode] ?? run.mode}</p>
      {run.totalQuestions > 0 && (
        <div className="sx-bar-row">
          <div className="sx-bar" role="img" aria-label={`${run.questionsAnswered} of ${run.totalQuestions} questions answered`}>
            <i style={{ width: `${pct}%` }} />
          </div>
          <span>
            {run.questionsAnswered} of {run.totalQuestions}
          </span>
        </div>
      )}
      <Link className="btn o" href={`/mock-interviews/${run.id}`}>
        {run.status === "READY" ? "Begin interview" : "Resume interview"}
        <Icon name="arrow-right" size={20} />
      </Link>
    </section>
  );
}

export function HomeView({ name, data }: { name: string; data: DashboardData }) {
  const first = name.trim().split(/\s+/)[0] || "there";
  const rate = data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0;
  return (
    <div className="sx">
      <header className="sx-head">
        <div>
          <h1>Welcome back, {first}</h1>
          <p>Here is how your interview practice is going.</p>
        </div>
        <Link className="btn lg" href="/mock-interviews/new">
          <Icon name="plus" size={20} />
          New interview
        </Link>
      </header>

      <section className="sx-kpis" aria-label="Summary">
        <Kpi icon="list-checks" label="Total interviews" value={String(data.total)} hint="All time" />
        <Kpi icon="check-circle" label="Completed" value={String(data.completed)} hint={data.total > 0 ? `${rate}% of all interviews` : "Finish one to see this"} />
        <Kpi icon="trend-up" label="Average score" value={data.avgScore === null ? "None yet" : `${data.avgScore}`} hint="Across scored interviews" />
        <Kpi icon="clock" label="Practice time" value={data.practiceMinutes > 0 ? fmtMinutes(data.practiceMinutes) : "None yet"} hint="Completed sessions" />
      </section>

      <div className="sx-grid">
        <section className="sx-card" aria-labelledby="sx-perf">
          <div className="sx-card-head">
            <h2 id="sx-perf">Performance</h2>
            <span className="sx-hint">Score of your last {Math.max(data.trend.length, 1)} scored interviews</span>
          </div>
          {data.trend.length > 0 ? (
            <LineChart points={data.trend} ariaLabel={`Scores from oldest to newest: ${data.trend.map((p) => p.value).join(", ")}`} />
          ) : (
            <div className="sx-empty">
              <span className="sx-ico">
                <Icon name="chart-line-up" size={24} />
              </span>
              <h3>Your score history starts here</h3>
              <p>Finish an interview and your scores will be charted over time.</p>
              <Link className="btn o" href="/mock-interviews/new">
                Start your first interview
              </Link>
            </div>
          )}
        </section>

        <div className="sx-stack">
          <Continue run={data.open} />
          <section className="sx-card" aria-labelledby="sx-skills">
            <div className="sx-card-head">
              <h2 id="sx-skills">Skills to improve</h2>
            </div>
            {data.weakSkills.length === 0 ? (
              <p className="sx-empty-note">Skill scores appear after your first scored interview.</p>
            ) : (
              <ul className="sx-skills">
                {data.weakSkills.map((s) => (
                  <li key={s.skill}>
                    <span>{s.skill}</span>
                    <b>{s.score}</b>
                    <i aria-hidden="true">
                      <u data-tone={scoreTone(s.score)} style={{ width: `${s.score}%` }} />
                    </i>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <section className="sx-card sx-flush" aria-labelledby="sx-recent">
        <div className="sx-card-head sx-pad">
          <h2 id="sx-recent">Recent interviews</h2>
          <Link className="back-link" href="/mock-interviews/history">
            View all
            <Icon name="arrow-right" size={16} />
          </Link>
        </div>
        {data.recent.length === 0 ? (
          <p className="sx-empty-note sx-pad">No interviews yet. They will be listed here.</p>
        ) : (
          <div className="sx-table-wrap">
            <table className="sx-table">
              <caption className="sr">Your most recent interviews</caption>
              <thead>
                <tr>
                  <th scope="col">Role</th>
                  <th scope="col">Type</th>
                  <th scope="col">Date</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="num">
                    Score
                  </th>
                  <th scope="col">
                    <span className="sr">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.recent.map((r) => {
                  const href = runHref(r);
                  return (
                    <tr key={r.id}>
                      <td className="sx-role">{r.targetRole || "Practice interview"}</td>
                      <td>{MODE_LABELS[r.mode] ?? r.mode}</td>
                      <td>{fmtDate(r.createdAt)}</td>
                      <td>
                        <span className="chip" data-tone={TONE[r.status]}>
                          {STATUS_LABELS[r.status] ?? r.status}
                        </span>
                      </td>
                      <td className="num">{r.score === null ? "None" : Math.round(r.score)}</td>
                      <td className="act">
                        {href && (
                          <Link className="btn o sx-sm" href={href}>
                            {isOpenRun(r) ? (r.status === "READY" ? "Begin" : "Resume") : "View report"}
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
