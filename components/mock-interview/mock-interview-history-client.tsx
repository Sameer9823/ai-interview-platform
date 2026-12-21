"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { EmptyPanel, InlineError, ListSkeleton } from "@/components/ui/states";
import { MODE_LABELS, STATUS_LABELS } from "./labels";
import { TONE, fmtDate, isOpenRun, runHref, type Run } from "./run-list";

const PAGE_SIZE = 10;
type HistoryRun = Run & { startedAt: string | null; completedAt: string | null };

const SORTS = [
  ["newest", "Newest first"],
  ["oldest", "Oldest first"],
  ["score_desc", "Highest score"],
  ["score_asc", "Lowest score"],
] as const;

function duration(r: HistoryRun) {
  if (!r.startedAt || !r.completedAt) return "None";
  const m = Math.round((new Date(r.completedAt).getTime() - new Date(r.startedAt).getTime()) / 60000);
  return m < 1 ? "Under 1 min" : `${Math.min(m, 180)} min`;
}

export function MockInterviewHistoryClient() {
  const [runs, setRuns] = useState<HistoryRun[] | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [mode, setMode] = useState("");
  const [sort, setSort] = useState<(typeof SORTS)[number][0]>("newest");
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // Wait a moment after typing before asking the server.
  useEffect(() => {
    const id = setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [search]);

  useEffect(() => {
    let alive = true;
    const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE), sort });
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    if (mode) params.set("mode", mode);
    fetch(`/api/mock-interviews/history?${params}`)
      .then((res) => {
        if (!res.ok) throw new Error("history");
        return res.json();
      })
      .then((data) => {
        if (!alive) return;
        setRuns(data.sessions as HistoryRun[]);
        setTotalPages(Math.max(1, data.pagination?.totalPages ?? 1));
        setTotal(data.pagination?.total ?? 0);
        setError(false);
      })
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [page, q, status, mode, sort, attempt]);

  const change = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLSelectElement>) => {
    set(e.target.value);
    setPage(1);
    setRuns(null);
  };
  const filtered = Boolean(q || status || mode);

  return (
    <div className="sx">
      <div className="sx-toolbar" role="search">
        <div className="sx-search">
          <label className="sr" htmlFor="h-search">
            Search by role
          </label>
          <input id="h-search" type="search" placeholder="Search by role" value={search} onChange={(e) => setSearch(e.target.value)} autoComplete="off" />
        </div>
        <label className="sr" htmlFor="h-status">
          Status
        </label>
        <select id="h-status" value={status} onChange={change(setStatus)}>
          <option value="">All statuses</option>
          {["COMPLETED", "IN_PROGRESS", "READY", "EXPIRED", "CANCELLED"].map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <label className="sr" htmlFor="h-mode">
          Interview type
        </label>
        <select id="h-mode" value={mode} onChange={change(setMode)}>
          <option value="">All types</option>
          {Object.entries(MODE_LABELS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <label className="sr" htmlFor="h-sort">
          Sort by
        </label>
        <select
          id="h-sort"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as typeof sort);
            setPage(1);
            setRuns(null);
          }}
        >
          {SORTS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <InlineError
          title="We could not load your history"
          onRetry={() => {
            setError(false);
            setRuns(null);
            setAttempt((a) => a + 1);
          }}
        >
          Check your connection and try again.
        </InlineError>
      ) : !runs ? (
        <ListSkeleton rows={5} />
      ) : runs.length === 0 ? (
        filtered ? (
          <EmptyPanel icon="list-checks" title="Nothing matches those filters">
            Try a different search, status or type.
          </EmptyPanel>
        ) : (
          <EmptyPanel
            icon="clock"
            title="No interviews yet"
            action={
              <Link className="btn o" href="/mock-interviews/new">
                Start an interview
              </Link>
            }
          >
            Finished interviews and their scorecards will be listed here.
          </EmptyPanel>
        )
      ) : (
        <section className="sx-card sx-flush" aria-label="Interviews">
          <div className="sx-table-wrap">
            <table className="sx-table">
              <caption className="sr">Interview history, {total} in total</caption>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Role</th>
                  <th scope="col">Type</th>
                  <th scope="col">Status</th>
                  <th scope="col">Duration</th>
                  <th scope="col" className="num">
                    Score
                  </th>
                  <th scope="col">
                    <span className="sr">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {runs.map((r) => {
                  const href = runHref(r);
                  return (
                    <tr key={r.id}>
                      <td>{fmtDate(r.createdAt)}</td>
                      <td className="sx-role">{r.targetRole || "Practice interview"}</td>
                      <td>{MODE_LABELS[r.mode] ?? r.mode}</td>
                      <td>
                        <span className="chip" data-tone={TONE[r.status]}>
                          {STATUS_LABELS[r.status] ?? r.status}
                        </span>
                      </td>
                      <td>{duration(r)}</td>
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
        </section>
      )}

      {runs && runs.length > 0 && (
        <nav className="pager" aria-label="Pagination">
          <button type="button" className="btn o" disabled={page === 1} onClick={() => { setRuns(null); setPage(page - 1); }}>
            <Icon name="arrow-left" size={20} />
            Previous
          </button>
          <span>
            Page {page} of {totalPages}
          </span>
          <button type="button" className="btn o" disabled={page >= totalPages} onClick={() => { setRuns(null); setPage(page + 1); }}>
            Next
            <Icon name="arrow-right" size={20} />
          </button>
        </nav>
      )}
    </div>
  );
}
