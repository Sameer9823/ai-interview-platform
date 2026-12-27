# Product redesign

Built on the existing CSS system and existing data. No mock data: every number comes from your database.
Tokens live in `app/globals.css` (light first, dark under `data-theme="dark"`). Product screen styles live in `app/saas.css`.

## What changed
- **Design tokens**: soft off white background, white surfaces, deep navy text, the original orange accent, radii capped at 16px,
  light shadows. Dark mode is kept. The theme cookie now defaults to light (`app/layout.tsx`).
- **Dashboard** (`components/mock-interview/dashboard-view.tsx`, `lib/dashboard/summary.ts`): welcome header with New interview,
  four summary cards (total, completed, average score, practice time), score chart, continue interview card, skills to improve
  (from your scorecards), recent interviews table. Loaded on the server, so there is no loading flicker.
- **Interview setup** (`mock-interview-config-client.tsx`): four steps with a progress indicator, a live summary and a review step.
  Every existing option is kept and the create request is unchanged.
- **History** (`mock-interview-history-client.tsx`): table with search, status and type filters, sorting, duration and score.
  Search, filters and sorting run on the server (`/api/mock-interviews/history` accepts `q`, `status`, `mode`, `sort`).
- **Results**: Download PDF report (opens the print dialog with every question expanded, print styles in `saas.css`),
  score by question chart, strengths and weaknesses.
- **Profile and settings**: usage for the last 30 days, daily limits, account and sign out.
- **Admin** (`/admin`, admins only, read only): users, interviews per day, completion rate, AI and voice cost per day,
  usage by operation and model, top users by cost, newest users, interviews by status.
- **Landing page**: video call style hero, bento grid, example scorecard.

## Not changed
Interview rooms (voice, realtime, LiveKit avatar) keep their layout and logic. They pick up the new tokens only.

## Known gaps
- No subscription or billing tables exist in the schema, so there is no plan management. The admin page says so.
- Language and voice preferences are chosen per interview in the setup wizard. The profile table has no columns for them.
- Admin cannot suspend users or change roles. There is no API for it.
- Two leftover Astryx files (`components/landing/mock-illustration.tsx`, `components/layout/theme-provider.tsx`) import
  `@astryxdesign/core`, which is not installed. Delete them or install the package before running `next build`.

## ChaiUI review
Fixed: no all caps labels in the new landing pieces, status chips are text with an outline and no fill, one solid button per screen.
Left on purpose because your brief asked for it: light theme by default, soft shadows on cards, orange accent in charts and bars.
ChaiUI says dark by default and no shadows. To switch the default to dark, change `"dark" ? "dark" : "light"` in `app/layout.tsx`
to the reverse. To remove shadows, set `--shadow-sm: none` in `app/globals.css`.
