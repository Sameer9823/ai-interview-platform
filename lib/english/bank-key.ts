export function assessmentQuestionKey(stimulus: string | null | undefined, prompt: string): string {
  return `${stimulus ?? ""}\u0000${prompt}`;
}

export function selectNewQuestions<T extends { prompt: string; stimulus?: string | null }>(
  items: T[],
  existingKeys: Iterable<string>,
): T[] {
  const seen = new Set(existingKeys);

  return items.filter((item) => {
    const key = assessmentQuestionKey(item.stimulus, item.prompt);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
