import { expect, it } from "vitest";
import { questionSchema } from "@/lib/english/validation";

it("requires the fields each task type is scored against", () => {
  const q = { taskType: "PASSAGE", prompt: "Why?", stimulus: "", referenceAnswer: "Because", prepSeconds: "0", responseSeconds: "20" };
  expect(questionSchema.safeParse(q).success).toBe(false);
  expect(questionSchema.safeParse({ ...q, stimulus: "A short talk." }).success).toBe(true);
  expect(questionSchema.safeParse({ ...q, taskType: "OPEN_OPINION", referenceAnswer: "" }).success).toBe(true);
});
