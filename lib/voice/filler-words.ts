const SINGLE_WORD_FILLERS = new Set(["um", "uh", "er", "ah", "like", "so", "actually", "basically", "literally", "y'know"]);

const TWO_WORD_FILLERS: [string, string][] = [["you", "know"]];

export function countFillerWords(transcript: string): { count: number; detected: string[] } {
  const tokens = (
    transcript
      .toLowerCase()
      .replace(/[\u2018\u2019]/g, "'")
      .match(/[a-z']+/g) ?? []
  )
    .map((token) => token.replace(/^'|'$/g, ""))
    .filter(Boolean);

  let count = 0;
  const detected: string[] = [];

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (!token) continue;

    if (SINGLE_WORD_FILLERS.has(token)) {
      count += 1;
      detected.push(token);
      continue;
    }

    const phrase = TWO_WORD_FILLERS.find(([first, second]) => tokens[i] === first && tokens[i + 1] === second);
    if (phrase) {
      count += 1;
      detected.push(phrase.join(" "));
      i += 1;
    }
  }

  return { count, detected };
}
