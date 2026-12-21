import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/guard";
import { ProfileForm } from "@/features/profile/profile-forms";
import { getLimitsConfig, getUserUsageStats } from "@/lib/ai/services/usage-manager";
import { signOutAction, deleteAccountAction } from "@/features/auth/actions";
import { Icon } from "@/components/ui/icons";
import type { FormState } from "@/lib/utils/form";

export const metadata: Metadata = { title: "Profile and settings" };

export default async function Page() {
  const u = await requireUser("/profile");
  const [usage, limits] = await Promise.all([getUserUsageStats(30), Promise.resolve(getLimitsConfig())]);
  const rows: [string, number][] = [
    ["Question generation", limits.questionGeneration.requestsPerDay],
    ["Answer evaluation", limits.answerEvaluation.requestsPerDay],
    ["Explanations", limits.explanation.requestsPerDay],
    ["Plan generation", limits.planGeneration.requestsPerDay],
  ];
  return (
    <div className="sx">
      <header className="sx-head">
        <div>
          <h1>Profile and settings</h1>
          <p>Your career stage is fixed after onboarding. Everything else can be updated.</p>
        </div>
      </header>
      <div className="sx-grid">
        <div className="sx-stack">
          <ProfileForm professional={u.careerStage === "PROFESSIONAL"} name={u.name} profile={u.profile} />
        </div>
        <div className="sx-stack">
          <section className="sx-card" aria-labelledby="pf-usage">
            <div className="sx-card-head">
              <h2 id="pf-usage">Plan and usage</h2>
            </div>
            <p className="sx-hint">Last 30 days</p>
            <p className="sx-continue-title">
              {usage ? usage.totalRequests.toLocaleString("en") : 0} AI requests
            </p>
            <p className="sx-hint" style={{ marginBottom: 16 }}>
              {usage ? usage.totalTokens.toLocaleString("en") : 0} tokens used
            </p>
            <h3 style={{ fontSize: 14, lineHeight: "20px", marginBottom: 8 }}>Daily limits</h3>
            <ul className="sx-skills">
              {rows.map(([label, n]) => (
                <li key={label}>
                  <span>{label}</span>
                  <b>{n} a day</b>
                </li>
              ))}
            </ul>
            <p className="sx-note" style={{ marginTop: 16 }}>
              Paid plans and billing are not set up in this project yet.
            </p>
          </section>
          <section className="sx-card" aria-labelledby="pf-account">
            <div className="sx-card-head">
              <h2 id="pf-account">Account</h2>
            </div>
            <p className="sx-hint">Signed in as</p>
            <p style={{ fontWeight: 600, overflowWrap: "anywhere", marginBottom: 16 }}>{u.email}</p>
            <form action={signOutAction}>
              <button className="btn o" type="submit">
                <Icon name="sign-out" size={20} />
                Sign out
              </button>
            </form>
            <form
              action={async (fd: FormData) => {
                await deleteAccountAction(null as unknown as FormState, fd);
              }}
              onSubmit={() => window.confirm("This marks your account for deletion and removes your stored recordings. Continue?")}
            >
              <input type="hidden" name="confirm" value="DELETE" />
              <button className="btn danger" type="submit" style={{ marginTop: 8 }}>
                Delete account
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
