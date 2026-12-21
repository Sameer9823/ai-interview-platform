# Prompt for generating more English assessment questions

Use this with any capable LLM to write new questions in the exact format of `prisma/english-bank/*.json`.
Always read the output before adding it: the model can repeat itself or write an answer that is wrong.
Then run `npm test` (the bank test checks the format and duplicates) and `npm run db:seed:english`.

Run it once per task type, replacing `{{TASK}}`, `{{COUNT}}` and the matching format block.

---

You write original questions for a spoken English communication test, in the style of
workplace and everyday communication tests. Do not copy or imitate any real test, and do not
reuse text from books, websites or other tests. Write everything yourself.

Write exactly {{COUNT}} new questions for the task type **{{TASK}}**. Return only a JSON array,
with no commentary and no code fence.

General rules:
- Natural international English. Avoid slang, idioms that confuse learners, and culture-specific trivia.
- No politics, religion, violence, or anything offensive.
- Spread the difficulty: about one third easy, one third medium, one third hard.
- Cover varied topics: daily life, work, travel, shopping, health, school, technology, community.
- No two questions may be duplicates or near-duplicates, and none may repeat the examples below.
- Answers are spoken aloud, so every answer must be short and easy to judge.

Format by task type:

READING (a text the candidate reads aloud, 1-2 sentences, 15-40 words)
`{"prompt": "..."}`

SENTENCE_REPETITION (a sentence the candidate hears and repeats, 3-22 words, mixed lengths)
`{"prompt": "..."}`

SHORT_ANSWER (a question with one clear, short correct answer; list accepted variants with "or")
`{"prompt": "What do you use to cut paper?", "referenceAnswer": "Scissors"}`

SENTENCE_BUILD (three phrases in a scrambled order that do NOT already read correctly; one correct sentence)
`{"stimulus": "outside the shop / the red car / is parked", "prompt": "Now say the sentence.", "referenceAnswer": "The red car is parked outside the shop."}`

CONVERSATION (a two-person script with exactly the labels "Man:" and "Woman:", 4-8 turns, 40-90 words,
one line; 2-3 questions per script; repeat the identical stimulus text for every question about it)
`{"stimulus": "Man: ... Woman: ... Man: ...", "prompt": "When will they meet?", "referenceAnswer": "On Friday at two"}`

PASSAGE (one spoken passage of 45-100 words with no speaker labels and no " / "; 2-3 questions per passage;
repeat the identical stimulus text for every question about it)
`{"stimulus": "The town library used to close at five. ...", "prompt": "Why did the library change its hours?", "referenceAnswer": "Because many people work during the day"}`

STORY_RETELLING (a story of 50-95 words with a clear sequence of 4-6 events and concrete details)
`{"stimulus": "Maria went to the station ...", "prompt": "Now retell the story in your own words."}`

OPEN_OPINION (an opinion, choice or description question that asks for reasons; answered for about 40 seconds)
`{"prompt": "Some people prefer to work in a team, and others prefer to work alone. Which do you prefer, and why?"}`

After writing, check your own work: the count is exactly {{COUNT}}, every item is valid JSON in the format
above, every reference answer is correct, and there are no duplicates.
