"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { EmptyPanel, InlineError, ListSkeleton } from "@/components/ui/states";
import { RunList, isOpenRun, runHref, type Run } from "./run-list";
import { MODE_LABELS } from "./labels";

export function MockInterviewDashboardClient() {
  const [runs, setRuns] = useState<Run[] | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    fetch("/api/mock-interviews/history?page=1&pageSize=20")
      .then((res) => {
        if (!res.ok) throw new Error("history");
        return res.json();
      })
      .then((data) => alive && setRuns(data.sessions as Run[]))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [attempt]);

  const load = () => {
    setError(false);
    setRuns(null);
    setAttempt((a) => a + 1);
  };

  if (error)
    return (
      <InlineError title="We could not load your interviews" onRetry={load}>
        Check your connection and try again.
      </InlineError>
    );
  if (!runs) return <ListSkeleton rows={4} />;

  const done = runs.filter((r) => r.status === "COMPLETED" && r.score !== null);
  const scores = done.map((r) => r.score as number);
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  const best = scores.length ? Math.round(Math.max(...scores)) : null;
  const open = runs.find(isOpenRun);
  const openHref = open ? runHref(open) : null;

  if (runs.length === 0)
    return (
      <EmptyPanel
        icon="microphone"
        title="Your first interview is one minute away"
        action={
          <Link className="btn lg" href="/mock-interviews/new">
            <Icon name="play" size={20} />
            Start an interview
          </Link>
        }
      >
        Pick a role, choose how long it should run and answer out loud. Your scorecard will show up here.
      </EmptyPanel>
    );

  return (
    <div className="page" style={{ maxWidth: "none" }}>
      {open && openHref && (
        <section className="start-card" aria-labelledby="resume-title">
          <div>
            <div className="chips">
              <span className="chip" data-tone="info">
                {open.status === "READY" ? "Ready to start" : "In progress"}
              </span>
              <span className="chip">{MODE_LABELS[open.mode] ?? open.mode}</span>
            </div>
            <h2 id="resume-title">{open.status === "READY" ? "Your interview is set up" : "Pick up where you left off"}</h2>
            <p>{open.targetRole || "Practice interview"}</p>
          </div>
          <Link className="btn lg" href={openHref}>
            {open.status === "READY" ? "Begin" : "Resume"}
            <Icon name="arrow-right" size={20} />
          </Link>
        </section>
      )}

      <section className="start-card" aria-labelledby="start-title">
        <div>
          <h2 id="start-title">Start a new practice interview</h2>
          <p>Choose a role and a round. The interviewer asks, you answer out loud, and you get a scorecard at the end.</p>
        </div>
        <Link className={open ? "btn o lg" : "btn lg"} href="/mock-interviews/new">
          <Icon name="plus" size={20} />
          New interview
        </Link>
      </section>

      {done.length > 0 && (
        <section aria-label="Your progress" className="stats stagger">
          <div className="stat" style={{ "--i": 0 } as React.CSSProperties}>
            <b>{done.length}</b>
            <span>Completed</span>
          </div>
          <div className="stat" style={{ "--i": 1 } as React.CSSProperties}>
            <b>{avg}</b>
            <span>Average score</span>
          </div>
          <div className="stat" style={{ "--i": 2 } as React.CSSProperties}>
            <b>{best}</b>
            <span>Best score</span>
          </div>
        </section>
      )}

      <section aria-labelledby="recent-title">
        <div className="sec-head" style={{ marginBottom: 16 }}>
          <h2 id="recent-title">Recent interviews</h2>
          <Link className="back-link" href="/mock-interviews/history">
            View all
            <Icon name="arrow-right" size={16} />
          </Link>
        </div>
        <RunList runs={runs.slice(0, 5)} />
      </section>
    </div>
  );
}
