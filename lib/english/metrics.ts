export interface Word { word: string; start: number; end: number }

const tokens = (s: string) => s.toLowerCase().match(/[a-z0-9']+/g) ?? [];

/** Word-level edit distance divided by reference length. 0 is an exact repetition. */
export function wordErrorRate(reference: string, spoken: string) {
  const a = tokens(reference), b = tokens(spoken);
  let row = b.map((_, i) => i + 1);
  a.forEach((w, i) => {
    let diagonal = i, left = i + 1;
    row = row.map((up, j) => {
      left = Math.min(up + 1, left + 1, diagonal + (w === b[j] ? 0 : 1));
      diagonal = up;
      return left;
    });
  });
  return a.length ? (b.length ? row[b.length - 1]! : a.length) / a.length : 0;
}

export function fluency(words: Word[]) {
  if (!words.length) return { wordsPerMinute: 0, longPauses: 0, fillers: 0 };
  const seconds = words.at(-1)!.end - words[0]!.start;
  return {
    wordsPerMinute: seconds > 0 ? Math.round((words.length / seconds) * 60) : 0,
    longPauses: words.filter((w, i) => i && w.start - words[i - 1]!.end >= 0.7).length,
    // Transcription often drops fillers, so treat this as a lower bound.
    fillers: words.filter((w) => /^(um+|uh+|er+|erm)[.,]?$/i.test(w.word)).length,
  };
}

/** Split into windows of at most `max` seconds, cutting after whole words. */
export function windows(words: Word[], max = 28) {
  const out: { from: number; to: number; text: string }[] = [];
  for (const w of words) {
    const last = out.at(-1);
    if (last && w.end - last.from <= max) Object.assign(last, { to: w.end, text: `${last.text} ${w.word}` });
    else out.push({ from: last ? last.to : 0, to: w.end, text: w.word });
  }
  return out;
}
