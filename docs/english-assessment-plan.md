# English assessment: audit and plan

## Audit
- Present: Next App Router, custom JWT auth (`requireUser`), Prisma/PostgreSQL, AI via `samai-sdk` (OpenAI, Anthropic or Google), Whisper transcription class, `AIUsageRecord` cost table, admin page.
- Missing: Redis, audio storage (`voice/captures` route stores no file), job worker, pronunciation analysis.

## Decisions needed before phases 3-4
1. Audio storage: S3-compatible private bucket (recommended).
2. Background jobs: a Postgres job table with a cron/worker (recommended, no new service) or Redis.
3. Pronunciation: a dedicated service such as Azure Pronunciation Assessment (recommended). A transcript cannot measure it.

## Phases
1. Navigation and landing pages (done).
2. Prisma models (EnglishAssessment, AssessmentSection, AssessmentQuestion, AssessmentAttempt, AssessmentResponse, AssessmentEvaluation, AssessmentReport) and admin question management. Separate from MockInterview*.
3. Mic/speaker test, consent, timed recorder, waveform, auto-submit. Server enforces deadlines.
4. Store audio, transcribe with timestamps, retry, delete on a retention schedule.
5. Versioned task rubrics. Deterministic where possible (word error rate for repetition); LLM returns evidence against rubric levels, code computes scores. No CEFR until validated.
6. Reports and history. The brief asks for Recharts (not installed; `components/ui/charts.tsx` exists).
7. Admin review and cost analytics.
