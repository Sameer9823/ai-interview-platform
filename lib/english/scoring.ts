import type { TASK_TYPES } from "./validation";

export const RUBRIC_VERSION = "rubric-1";
type Task = (typeof TASK_TYPES)[number];
export type Criterion = "content" | "accuracy" | "grammar" | "vocabulary" | "construction" | "pronunciation" | "fluency";
export type Scores = Partial<Record<Criterion, number>>;
export type Measured = Partial<Record<Criterion, number | null>>;

/** Percent weight of each criterion per task. Unvalidated starting values: calibrate against human ratings. */
export const WEIGHTS: Record<Task, Scores> = {
  READING: { accuracy: 50, pronunciation: 25, fluency: 25 },
  SENTENCE_BUILD: { content: 40, grammar: 20, construction: 20, pronunciation: 10, fluency: 10 },
  SHORT_ANSWER: { content: 100 },
  SENTENCE_REPETITION: { accuracy: 50, pronunciation: 25, fluency: 25 },
  CONVERSATION: { content: 70, grammar: 15, pronunciation: 15 },
  PASSAGE: { content: 70, grammar: 15, pronunciation: 15 },
  STORY_RETELLING: { content: 35, vocabulary: 15, grammar: 10, construction: 10, pronunciation: 10, fluency: 20 },
  OPEN_OPINION: { content: 20, vocabulary: 20, grammar: 15, construction: 15, pronunciation: 15, fluency: 15 },
};

/** Only the criteria this task counts. A null criterion (not measurable) is dropped and the rest re-weighted. An irrelevant answer scores 0. */
export function scoreTask(task: Task, measured: Measured) {
  const criteria: Scores = {};
  let total = 0, used = 0;
  for (const [key, weight] of Object.entries(WEIGHTS[task]) as [Criterion, number][]) {
    if (measured[key] === null) continue;
    criteria[key] = measured[key] ?? 0;
    total += criteria[key]! * weight;
    used += weight;
  }
  return { criteria, total: measured.content === 0 || !used ? 0 : Math.round(total / used) };
}

const mean = (n: number[]) => (n.length ? Math.round(n.reduce((a, b) => a + b, 0) / n.length) : null);

export function buildReport(answers: { task: Task; criteria: Scores; total: number }[]) {
  const of = (key: Criterion, tasks?: Task[]) => mean(answers.filter((a) => (!tasks || tasks.includes(a.task)) && a.criteria[key] !== undefined).map((a) => a.criteria[key]!));
  const sections = [...new Set(answers.map((a) => a.task))].map((task) => ({ task, score: mean(answers.filter((a) => a.task === task).map((a) => a.total))! }));
  const listening = [of("content", ["SHORT_ANSWER", "CONVERSATION", "PASSAGE", "STORY_RETELLING"]), of("accuracy")].filter((n) => n !== null);
  return {
    overall: mean(sections.map((s) => s.score)),
    sections,
    dimensions: {
      pronunciation: of("pronunciation"), fluency: of("fluency"), vocabulary: of("vocabulary"),
      grammar: of("grammar"), construction: of("construction"), listening: mean(listening),
    },
  };
}
