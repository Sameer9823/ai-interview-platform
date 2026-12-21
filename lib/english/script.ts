/** Splits an audio script into voiced segments. "Man:" and "Woman:" labels get different voices. */
export function segments(stimulus: string | null, prompt: string) {
  const out: { voice: string; text: string }[] = [];
  if (stimulus?.includes(" / ")) out.push(...stimulus.split(" / ").map((text) => ({ voice: "alloy", text: text.trim() })));
  else if (stimulus) {
    const parts = stimulus.split(/\b(Man|Woman):\s*/);
    if (parts.length === 1) out.push({ voice: "alloy", text: stimulus });
    for (let i = 1; i < parts.length; i += 2) out.push({ voice: parts[i] === "Man" ? "onyx" : "nova", text: parts[i + 1]!.trim() });
  }
  out.push({ voice: "alloy", text: prompt });
  return out.filter((s) => s.text);
}
