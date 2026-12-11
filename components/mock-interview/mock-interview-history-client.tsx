"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { EmptyPanel, InlineError, ListSkeleton } from "@/components/ui/states";
import { STATUS_LABELS } from "./labels";
import { RunList, type Run } from "./run-list";

const PAGE_SIZE = 10;

export function MockInterviewHistoryClient() {
  const [runs, setRuns] = useState<Run[] | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [status, setStatus] = useState("");
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    fetch(`/api/mock-interviews/history?page=${page}&pageSize=${PAGE_SIZE}`)
      .then((res) => {
        if (!res.ok) throw new Error("history");
        return res.json();
      })
      .then((data) => {
        if (!alive) return;
        setRuns(data.sessions as Run[]);
        setTotalPages(Math.max(1, data.pagination?.totalPages ?? 1));
      })
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [page, attempt]);

  const load = () => {
    setError(false);
    setRuns(null);
    setAttempt((a) => a + 1);
  };
  const goTo = (p: number) => {
    setRuns(null);
    setPage(p);
  };

  if (error)
    return (
      <InlineError title="We could not load your history" onRetry={load}>
        Check your connection and try again.
      </InlineError>
    );
  if (!runs) return <ListSkeleton rows={5} />;

  const shown = status ? runs.filter((r) => r.status === status) : runs;

  if (runs.length === 0 && page === 1)
    return (
      <EmptyPanel
        icon="clock"
        title="No interviews yet"
        action={
          <Link className="btn lg" href="/mock-interviews/new">
            Start an interview
          </Link>
        }
      >
        Finished interviews and their scorecards will be listed here.
      </EmptyPanel>
    );

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <div className="toolbar">
        <label htmlFor="status-filter" className="sr">
          Filter by status
        </label>
        <select id="status-filter" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {["COMPLETED", "IN_PROGRESS", "READY", "EXPIRED", "CANCELLED"].map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <span className="mut" style={{ fontSize: 14, lineHeight: "20px" }}>
          Filter applies to this page
        </span>
      </div>

      {shown.length === 0 ? (
        <EmptyPanel icon="list-checks" title="Nothing matches that filter">
          Try another status, or look at the next page.
        </EmptyPanel>
      ) : (
        <RunList runs={shown} />
      )}

      <nav className="pager" aria-label="Pagination">
        <button type="button" className="btn o" disabled={page === 1} onClick={() => goTo(page - 1)}>
          <Icon name="arrow-left" size={20} />
          Newer
        </button>
        <span>
          Page {page} of {totalPages}
        </span>
        <button type="button" className="btn o" disabled={page >= totalPages} onClick={() => goTo(page + 1)}>
          Older
          <Icon name="arrow-right" size={20} />
        </button>
      </nav>
    </div>
  );
}
