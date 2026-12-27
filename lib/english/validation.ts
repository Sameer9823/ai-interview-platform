import { z } from "zod";

export const TASK_TYPES = ["SHORT_ANSWER", "SENTENCE_REPETITION", "CONVERSATION", "PASSAGE", "STORY_RETELLING", "OPEN_OPINION"] as const;

const text = z.string().trim().max(4000);

export const questionSchema = z
  .object({
    taskType: z.enum(TASK_TYPES),
    prompt: text.min(1),
    // shortcut: each comprehension question repeats its audio script; add a stimulus model when one clip serves many questions.
    stimulus: text,
    referenceAnswer: text,
    prepSeconds: z.coerce.number().int().min(0).max(300),
    responseSeconds: z.coerce.number().int().min(3).max(600),
  })
  .refine((q) => !["CONVERSATION", "PASSAGE", "STORY_RETELLING"].includes(q.taskType) || q.stimulus, "This task needs an audio script")
  .refine((q) => !["SHORT_ANSWER", "CONVERSATION", "PASSAGE"].includes(q.taskType) || q.referenceAnswer, "This task needs an expected answer");
