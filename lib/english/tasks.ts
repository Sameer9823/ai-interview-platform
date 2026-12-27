/** The six task types, each with an original sample prompt. */
export const TASKS = [
  { name: "Short answer", measures: "Relevance and correctness", sample: "What do you use to keep rain off while walking?" },
  { name: "Sentence repetition", measures: "Listening and accuracy", sample: "The meeting was moved to Thursday afternoon." },
  { name: "Conversation comprehension", measures: "Listening comprehension", sample: "Two colleagues agree to swap shifts. Who will work on Friday, and why?" },
  { name: "Passage comprehension", measures: "Listening comprehension", sample: "After a talk about a town library, say what changed when it began opening late." },
  { name: "Story retelling", measures: "Meaning, sequence, vocabulary and fluency", sample: "Retell a short story about a traveller who boards the wrong train." },
  { name: "Open opinion", measures: "Language quality and communication", sample: "Should teams have one day a week without meetings? Explain your view." },
] as const;
