import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { HomeView, fmtMinutes } from "@/components/mock-interview/dashboard-view";
import { MeetingMock } from "@/components/landing/meeting-mock";
import { ScorecardPreview } from "@/components/landing/scorecard-preview";
import { BarChart, LineChart } from "@/components/ui/charts";
import type { DashboardData, DashRun } from "@/lib/dashboard/summary";

const run = (over: Partial<DashRun>): DashRun => ({
  id: "r1",
  mode: "MIXED",
  targetRole: "Product manager",
  status: "COMPLETED",
  createdAt: new Date("2026-12-10T09:30:00Z").toISOString(),
  score: 80,
  questionsAnswered: 5,
  totalQuestions: 5,
  minutes: 24,
  ...over,
});
const data = (over: Partial<DashboardData> = {}): DashboardData => ({
  total: 0,
  completed: 0,
  avgScore: null,
  practiceMinutes: 0,
  trend: [],
  weakSkills: [],
  recent: [],
  open: null,
  ...over,
});
const html = (d: DashboardData) => renderToStaticMarkup(<HomeView name="Sameer Selokar" data={d} />);

describe("dashboard", () => {
  it("greets by first name and offers a new interview", () => {
    const out = html(data());
    expect(out).toContain("Welcome back, Sameer");
    expect(out).toContain('href="/mock-interviews/new"');
  });

  it("shows empty states before any interview exists", () => {
    const out = html(data());
    expect(out).toContain("Your score history starts here");
    expect(out).toContain("Nothing in progress");
    expect(out).toContain("No interviews yet");
  });

  it("shows the four summary numbers and recent rows with the right actions", () => {
    const out = html(
      data({
        total: 4,
        completed: 3,
        avgScore: 78,
        practiceMinutes: 95,
        trend: [
          { label: "1 Dec", value: 70 },
          { label: "5 Dec", value: 86 },
        ],
        weakSkills: [{ skill: "System design", score: 52 }],
        recent: [run({ id: "a", status: "IN_PROGRESS", score: null }), run({ id: "b", score: 90 })],
        open: run({ id: "a", status: "IN_PROGRESS", score: null, questionsAnswered: 2, totalQuestions: 5 }),
      }),
    );
    expect(out).toContain("75% of all interviews");
    expect(out).toContain("1 h 35 min");
    expect(out).toContain("System design");
    expect(out).toContain("Resume interview");
    expect(out).toContain('href="/mock-interviews/b/results"');
    expect(out).toContain("View report");
  });

  it("formats minutes", () => {
    expect(fmtMinutes(45)).toBe("45 min");
    expect(fmtMinutes(120)).toBe("2 h 0 min");
  });
});

describe("charts", () => {
  it("describe their data for screen readers", () => {
    expect(renderToStaticMarkup(<LineChart ariaLabel="Scores: 70, 86" points={[{ label: "a", value: 70 }, { label: "b", value: 86 }]} />)).toContain('aria-label="Scores: 70, 86"');
    expect(renderToStaticMarkup(<BarChart ariaLabel="Per day" bars={[{ label: "a", value: 0 }, { label: "b", value: 3 }]} />)).toContain("<title>b: 3</title>");
  });
});

describe("landing illustrations", () => {
  it("label themselves as examples", () => {
    expect(renderToStaticMarkup(<MeetingMock />)).toContain("not a real transcript");
    expect(renderToStaticMarkup(<ScorecardPreview />)).toContain("Example only");
  });
});
