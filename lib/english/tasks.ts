/** The eight task types, in test order. */
export const TASKS = [
  { key: "READING", name: "Reading", measures: "Pronunciation and reading fluency", how: "A short text appears on screen. Read it silently, then read it aloud after the beep." },
  { key: "SENTENCE_REPETITION", name: "Repeat", measures: "Listening and accuracy", how: "Listen to a sentence, then say it exactly as you heard it." },
  { key: "SHORT_ANSWER", name: "Short answer", measures: "Relevance and correctness", how: "Listen to a question and answer with a word or a short phrase." },
  { key: "SENTENCE_BUILD", name: "Sentence builds", measures: "Sentence construction", how: "Hear three phrases in a mixed order, then say them as one correct sentence." },
  { key: "CONVERSATION", name: "Conversation", measures: "Listening comprehension", how: "Listen to a short conversation between two people, then answer questions about it." },
  { key: "PASSAGE", name: "Passage", measures: "Listening comprehension", how: "Listen to a short passage, then answer questions about it." },
  { key: "STORY_RETELLING", name: "Story retelling", measures: "Meaning, sequence, vocabulary and fluency", how: "Listen to a short story, then retell it in your own words with as many details as you can." },
  { key: "OPEN_OPINION", name: "Opinion", measures: "Language quality and communication", how: "Listen to a question about everyday life and give your opinion with reasons." },
] as const;
