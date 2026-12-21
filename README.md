# InterviewPilot — AI Voice Interview

One product: an AI voice interview. Sign up, onboard, configure a voice
interview, give consent, speak and hear questions, get an evaluation and a
report.

Next.js (App Router), React 19, TypeScript strict, Zod 3, Prisma schema for
PostgreSQL, samai-sdk 0.3.7.

## Run it

    npm install
    cp .env.example .env        # set DATABASE_URL and AUTH_SECRET
    npx prisma migrate deploy
    npm run dev                 # http://localhost:3000

Sign-up and interviews require PostgreSQL. Voice works out of the box with the
`BROWSER_NATIVE` provider (browser speech recognition and speech synthesis), so
no AI or voice API keys are required.

## Environment

| Variable                       | What it does                                                      |
| ------------------------------ | ----------------------------------------------------------------- |
| `DATABASE_URL`                 | PostgreSQL connection string.                                     |
| `AUTH_SECRET`                  | Signs the session cookie (`openssl rand -base64 32`).             |
| `AI_PROVIDER` / `AI_MODEL`     | Optional AI provider (`openai` / `anthropic` / `google`) and model. |
| `OPENAI_API_KEY` etc.          | Provider key for the chosen `AI_PROVIDER`.                        |
| `AI_TIMEOUT_MS`, `AI_MAX_RETRIES`, `AI_BUDGET_USD` | Optional AI call tuning and spend cap.            |
| Voice provider keys            | Only needed if you switch away from `BROWSER_NATIVE`.            |

## Voice providers

The default provider is `BROWSER_NATIVE`: it uses the browser's built-in speech
recognition and speech synthesis, so it needs no keys and works locally. Other
providers can be configured through the AI provider settings; the app never
requires a paid key to run the voice flow.

## Commands

| Command                                       | What it does                          |
| --------------------------------------------- | ------------------------------------- |
| `npm run dev` / `build` / `start`             | develop, build, serve                 |
| `npm run lint` / `typecheck` / `format:check` | quality gates                         |
| `npm test`                                    | Vitest unit tests, no paid AI calls   |
| `npm run contrast`                            | contrast ratios from the real CSS     |

## Structure

    app/                routes and global CSS (public, private app, voice API)
    components/         ui, layout, landing, mock-interview
    features/           actions and screens: auth, onboarding, profile
    lib/                validation, permissions, auth, ai, voice, data, db
    prisma/             schema, dev seed, english-bank/ (assessment question bank)
    scripts/            contrast
    tests/              unit tests
    docs/               design system, accessibility, AI guardrails, question generation prompt

## English assessment question bank

`prisma/english-bank/` holds about 1,000 original questions, one JSON file per task type.
Load them with `npm run db:seed:english` (safe to repeat; only missing questions are added).
To write more, use the prompt in `docs/QUESTION_GENERATION_PROMPT.md`, then run `npm test`.