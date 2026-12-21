import { TASK_TYPES } from "./validation";

/** Allowance per question for prompt playback and upload, on top of the section limits. */
export const GRACE_SECONDS = 120;

type Section<Q> = { taskType: (typeof TASK_TYPES)[number]; prepSeconds: number; responseSeconds: number; questions: Q[] };

export function orderedQuestions<Q extends { createdAt: Date }>(sections: Section<Q>[]) {
  return [...sections]
    .sort((a, b) => TASK_TYPES.indexOf(a.taskType) - TASK_TYPES.indexOf(b.taskType))
    .flatMap(({ questions, ...s }) => [...questions].sort((a, b) => +a.createdAt - +b.createdAt).map((q) => ({ ...s, question: q })));
}

/** A question's clock starts when the previous answer arrived (or the attempt began). */
export function isLate(since: Date, s: { prepSeconds: number; responseSeconds: number }, now = new Date()) {
  return +now - +since > (s.prepSeconds + s.responseSeconds + GRACE_SECONDS) * 1000;
}

/** The questions of one attempt, in the order they were drawn. Older attempts have no stored draw and use every question. */
export function attemptQuestions<Q extends { id: string; createdAt: Date }>(ids: string[], sections: Section<Q>[]) {
  const all = orderedQuestions(sections);
  if (!ids.length) return all;
  const byId = new Map(all.map((s) => [s.question.id, s]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}
