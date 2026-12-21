import { TASK_TYPES } from "./validation";

type Task = (typeof TASK_TYPES)[number];
interface Q { id: string; stimulus: string | null; prompt: string; createdAt: Date }

/** Questions per task in a single-task practice. */
export const PRACTICE_ITEMS = 3;

/**
 * Picks the questions for one attempt. Questions sharing an audio script stay together,
 * and groups the person has not answered before are used first, so repeat attempts feel new.
 */
export function drawQuestions(
  sections: { taskType: Task; drawCount: number | null; questions: Q[] }[],
  seen: Set<string>,
  only: Task | null,
  random = Math.random,
) {
  const shuffle = <T,>(a: T[]) => a.map((v) => [random(), v] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  return sections
    .filter((s) => !only || s.taskType === only)
    .sort((a, b) => TASK_TYPES.indexOf(a.taskType) - TASK_TYPES.indexOf(b.taskType))
    .flatMap((s) => {
      const groups = new Map<string, Q[]>();
      for (const q of [...s.questions].sort((a, b) => +a.createdAt - +b.createdAt)) groups.set(q.stimulus ?? q.id, [...(groups.get(q.stimulus ?? q.id) ?? []), q]);
      const all = [...groups.values()];
      const isNew = (g: Q[]) => !g.some((q) => seen.has(q.id));
      const limit = only ? Math.min(s.drawCount ?? all.length, PRACTICE_ITEMS) : (s.drawCount ?? all.length);
      let picked = [...shuffle(all.filter(isNew)), ...shuffle(all.filter((g) => !isNew(g)))].slice(0, limit).flat();
      // Sentences get longer as the task goes on.
      if (s.taskType === "SENTENCE_REPETITION" || s.taskType === "READING") picked = picked.sort((a, b) => a.prompt.length - b.prompt.length);
      return picked.map((q) => q.id);
    });
}
