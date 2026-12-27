import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/guard";
import { getAdminStats } from "@/lib/admin/stats";
import { BarChart } from "@/components/ui/charts";
import { Icon, type IconName } from "@/components/ui/icons";
import { STATUS_LABELS } from "@/components/mock-interview/labels";
import { CAREER_STAGE_LABELS } from "@/lib/utils/labels";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

const usd = (n: number) => (n < 1 && n > 0 ? `$${n.toFixed(3)}` : `$${n.toFixed(2)}`);
const num = (n: number) => n.toLocaleString("en");
const date = (d: Date) => d.toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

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

export default async function AdminPage() {
  const me = await requireUser("/admin");
  if (me.platformRole !== "ADMIN") notFound();
  const s = await getAdminStats();
  const rate = s.interviews > 0 ? Math.round((s.completed / s.interviews) * 100) : 0;

  return (
    <div className="sx">
      <header className="sx-head">
        <div>
          <h1>Admin</h1>
          <p>Users, interview activity, usage and AI cost. Read only, from your own database.</p>
        </div>
      </header>
      <Link className="btn o" href="/admin/english">
        Manage English assessments
      </Link>

      <section className="sx-kpis" aria-label="Platform summary">
        <Kpi icon="user" label="Users" value={num(s.users)} hint={`${num(s.newUsers)} joined in the last 7 days`} />
        <Kpi icon="list-checks" label="Interviews" value={num(s.interviews)} hint={`${num(s.interviews7)} in the last 7 days`} />
        <Kpi icon="check-circle" label="Completion rate" value={`${rate}%`} hint={`${num(s.completed)} completed`} />
        <Kpi icon="chart-line-up" label="AI and voice cost, 30 days" value={usd(s.ai.cost + s.voice.cost)} hint="Sum of recorded estimates" />
      </section>

      <div className="sx-two">
        <section className="sx-card" aria-labelledby="ad-int">
          <div className="sx-card-head">
            <h2 id="ad-int">Interviews per day</h2>
            <span className="sx-hint">Last 14 days</span>
          </div>
          <BarChart bars={s.perDay.map((d) => ({ label: d.label, value: d.interviews }))} ariaLabel={`Interviews per day: ${s.perDay.map((d) => `${d.label} ${d.interviews}`).join(", ")}`} />
        </section>
        <section className="sx-card" aria-labelledby="ad-cost">
          <div className="sx-card-head">
            <h2 id="ad-cost">Estimated cost per day</h2>
            <span className="sx-hint">AI plus voice, last 14 days</span>
          </div>
          <BarChart bars={s.perDay.map((d) => ({ label: d.label, value: d.cost }))} format={usd} ariaLabel={`Estimated cost per day: ${s.perDay.map((d) => `${d.label} ${usd(d.cost)}`).join(", ")}`} />
        </section>
      </div>

      <div className="sx-two">
        <section className="sx-card sx-flush" aria-labelledby="ad-op">
          <div className="sx-card-head">
            <h2 id="ad-op">AI usage by operation</h2>
            <span className="sx-hint">
              {num(s.ai.requests)} requests, {num(s.ai.tokens)} tokens
            </span>
          </div>
          <div className="sx-table-wrap">
            <table className="sx-table">
              <caption className="sr">AI usage by operation, last 30 days</caption>
              <thead>
                <tr>
                  <th scope="col">Operation</th>
                  <th scope="col" className="num">Requests</th>
                  <th scope="col" className="num">Tokens</th>
                  <th scope="col" className="num">Cost</th>
                </tr>
              </thead>
              <tbody>
                {s.byOperation.length === 0 ? (
                  <tr>
                    <td colSpan={4}>No AI usage recorded yet.</td>
                  </tr>
                ) : (
                  s.byOperation.map((o) => (
                    <tr key={o.name}>
                      <td className="sx-role">{o.name}</td>
                      <td className="num">{num(o.requests)}</td>
                      <td className="num">{num(o.tokens)}</td>
                      <td className="num">{usd(o.cost)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
        <section className="sx-card sx-flush" aria-labelledby="ad-model">
          <div className="sx-card-head">
            <h2 id="ad-model">AI usage by model</h2>
            <span className="sx-hint">
              Voice: {num(s.voice.minutes)} min of audio, {usd(s.voice.cost)}
            </span>
          </div>
          <div className="sx-table-wrap">
            <table className="sx-table">
              <caption className="sr">AI usage by model, last 30 days</caption>
              <thead>
                <tr>
                  <th scope="col">Model</th>
                  <th scope="col" className="num">Requests</th>
                  <th scope="col" className="num">Tokens</th>
                  <th scope="col" className="num">Cost</th>
                </tr>
              </thead>
              <tbody>
                {s.byModel.length === 0 ? (
                  <tr>
                    <td colSpan={4}>No AI usage recorded yet.</td>
                  </tr>
                ) : (
                  s.byModel.map((m) => (
                    <tr key={m.name}>
                      <td className="sx-role">{m.name}</td>
                      <td className="num">{num(m.requests)}</td>
                      <td className="num">{num(m.tokens)}</td>
                      <td className="num">{usd(m.cost)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="sx-card sx-flush" aria-labelledby="ad-users">
        <div className="sx-card-head">
          <h2 id="ad-users">Newest users</h2>
          <span className="sx-hint">
            {num(s.onboarded)} of {num(s.users)} finished onboarding
          </span>
        </div>
        <div className="sx-table-wrap">
          <table className="sx-table">
            <caption className="sr">Newest users</caption>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Email</th>
                <th scope="col">Stage</th>
                <th scope="col">Joined</th>
                <th scope="col" className="num">Interviews</th>
                <th scope="col">Role</th>
              </tr>
            </thead>
            <tbody>
              {s.recentUsers.map((u) => (
                <tr key={u.id}>
                  <td className="sx-role">{u.name}</td>
                  <td>{u.email}</td>
                  <td>{u.careerStage ? CAREER_STAGE_LABELS[u.careerStage as keyof typeof CAREER_STAGE_LABELS] : "Not set"}</td>
                  <td>{date(u.createdAt)}</td>
                  <td className="num">{u._count.mockInterviewSessions}</td>
                  <td>{u.platformRole === "ADMIN" ? "Admin" : "Member"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="sx-two">
        <section className="sx-card sx-flush" aria-labelledby="ad-top">
          <div className="sx-card-head">
            <h2 id="ad-top">Top users by AI cost</h2>
            <span className="sx-hint">Last 30 days</span>
          </div>
          <div className="sx-table-wrap">
            <table className="sx-table">
              <caption className="sr">Top users by AI cost</caption>
              <thead>
                <tr>
                  <th scope="col">User</th>
                  <th scope="col" className="num">Requests</th>
                  <th scope="col" className="num">Cost</th>
                </tr>
              </thead>
              <tbody>
                {s.topUsers.length === 0 ? (
                  <tr>
                    <td colSpan={3}>No AI usage recorded yet.</td>
                  </tr>
                ) : (
                  s.topUsers.map((u) => (
                    <tr key={u.email || u.name}>
                      <td>
                        <span className="sx-role">{u.name}</span>
                        <br />
                        <span className="sx-hint">{u.email}</span>
                      </td>
                      <td className="num">{num(u.requests)}</td>
                      <td className="num">{usd(u.cost)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
        <section className="sx-card" aria-labelledby="ad-status">
          <div className="sx-card-head">
            <h2 id="ad-status">Interviews by status</h2>
          </div>
          <ul className="sx-skills">
            {s.byStatus.map((b) => (
              <li key={b.status}>
                <span>{STATUS_LABELS[b.status] ?? b.status}</span>
                <b>{num(b.count)}</b>
                <i aria-hidden="true">
                  <u style={{ width: `${s.interviews ? (b.count / s.interviews) * 100 : 0}%` }} />
                </i>
              </li>
            ))}
          </ul>
          <p className="sx-note" style={{ marginTop: 24 }}>
            Subscriptions: this project has no plan or billing tables yet, so this page shows usage and cost per user instead. User actions such as suspending an account are not built.
          </p>
        </section>
      </div>
    </div>
  );
}
