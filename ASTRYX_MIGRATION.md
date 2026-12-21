# Astryx migration

Move the UI of InterviewPilot (Next.js 16 App Router, React 19, TypeScript strict) from
hand-written CSS to Astryx (`@astryxdesign/core`). Change only the UI layer.

Work one phase or screen group at a time. Each session ends with a working app that passes
`npm run typecheck`, `npm run lint`, `npm test` and `npm run build`, then a commit.
Track progress in `docs/MIGRATION_STATUS.md` (a checklist of every screen below).

## Hard rules

- Keep all logic unchanged: server actions, API routes, Prisma, the hooks in `lib/realtime`
  and `lib/voice`, state machines, validation, redirects, copy text. Only markup, styling and
  component imports change.
- Never guess Astryx APIs. Before using a component, run `astryx component <Name>`. Names
  differ from other libraries: buttons, badges, tokens and tabs take text in `label` (Text,
  Heading and Link take children), booleans start with `is` or `has`, and every input takes
  `value` and `onChange`.
- Start every page from a template, never from scratch: `astryx build "<what the page is for>"`,
  then `astryx template <name> <path>`. Keep the template's frame, gap and padding. Replace
  only the content.
- Smallest change that works. No wrappers, no extra options, no custom CSS for something a
  component or token already does.
- No new dependencies except `@astryxdesign/core`, `@astryxdesign/cli`, and what
  `astryx template` or `astryx doctor` say a chosen template needs (usually
  `@heroicons/react`). Avoid `recharts` unless a screen really needs a chart.
- Keep accessibility: every input labelled, visible focus, `aria-live` on the interview
  transcript and status, 44px touch targets, text never relies on colour alone, and
  `prefers-reduced-motion` respected.
- During the migration the old CSS and Astryx coexist. Delete old CSS rules only when the
  screen that used them has moved.

## Phase 0 - Setup

1. `npm i @astryxdesign/core` and `npm i -D @astryxdesign/cli` at the same version. Pin both
   exactly (no `^` or `~`). Run `astryx init` and follow the agent docs it writes. Run
   `astryx doctor` and fix what it reports.
2. Run `astryx docs` to list topics. Read the ones for app setup, theming, dark and light
   mode, and `author-a-theme`.

## Phase 1 - Theme and shell

3. Keep the current look: dark by default with a light toggle, one accent (orange, live
   state only), Manrope, calm and flat. Run `astryx theme list` and add the closest theme.
   If none matches, eject one and set the tokens from `docs/DESIGN_SYSTEM.md`: accent
   `#ff7d0c` dark and `#c2410c` light, backgrounds `#000000` / `#181818` / `#1F1F1F`,
   Manrope. Use `astryx theme use`. Wire dark default and the light toggle through Astryx's
   mode support, and replace `components/layout/theme-toggle.tsx` with it.
4. Replace `components/layout/app-shell.tsx` and `private-layout.tsx` with Astryx `AppShell`
   (scaffold from `astryx template shell-top-nav` or the blank shell). Keep the same nav
   items, sign-out action and user display.

## Phase 2 - Screens

One group at a time. Build and check after each.

5. **Shared UI.** `components/ui/*`: replace Button, TextField, SelectField, TextAreaField,
   Card, Badge, EmptyState, ProgressBar, ChoiceGroup and icons with Astryx components
   (`astryx search '<need>'` for each). Keep each call site's props meaning the same. Do not
   leave a wrapper layer behind. Do this first so later screens use only Astryx.
6. **Sign in and sign up.** `features/auth/*-form.tsx`, `app/sign-in`, `app/sign-up`.
   Template `login-card` (or `login`). Keep the server action wiring and error display.
7. **Onboarding.** `features/onboarding/onboarding-wizard.tsx`. Template `form-wizard`. Keep
   steps, validation and actions.
8. **Dashboards, list, history and results.** Student and professional dashboards,
   `/mock-interviews`, history, results (`components/mock-interview/*-dashboard-client`,
   `*-history-client`, `*-results-client`, `run-list`). Template `dashboard` or
   `dashboard-scorecard` for results. Skip charts; use tiles and tables.
9. **New interview and detail.** `mock-interview-config-client`,
   `mock-interview-detail-client`. Template `contact-form` (or the basic form) for config,
   Card plus list for detail. Keep advanced options hidden.
10. **Interview rooms.** `voice-interview-room-client.tsx`,
    `realtime-interview-room-client.tsx`, `avatar-stage.tsx`, `avatar-video.tsx`. Run
    `astryx build "live voice interview room with transcript"` and read
    `astryx template ai-chat`. No template matches exactly, so scaffold the frame, then fit
    the existing state, timer, mic and consent controls into it. The one accent colour marks
    only listening and speaking. Do `voice-interview-room-client.tsx` (793 lines) in its own
    session.
11. **Landing, legal, profile, not-found.** `app/page.tsx`, `components/landing/*`,
    `app/landing.css`, `components/landing/legal-page.tsx`, `app/not-found.tsx`,
    `features/profile/profile-forms.tsx`. Template `centered-hero` for the hero, then Astryx
    sections for how it works, who it is for, FAQ and the final CTA. Keep the existing copy.

## Phase 3 - Clean up

12. Delete `app/ui.css`, `app/landing.css` and the unused parts of `app/globals.css`. Keep
    only what Astryx cannot provide (for example reset lines for the root layout). Remove
    their imports from `app/layout.tsx`.
13. Delete `scripts/contrast.mjs` and `tests/contrast.test.ts`, and remove the `contrast`
    script from `package.json`, because the CSS tokens they read no longer exist. Update
    `docs/DESIGN_SYSTEM.md` to say the design system is Astryx plus the theme, and list the
    theme file path. Remove `THIRD_PARTY_NOTICES.md` entries for anything no longer used.
14. Re-read every changed file. Replace any raw `<div>` or `<span>`, imported `.css` or
    `@apply`, and hardcoded `#hex` or `px` value with the Astryx component or token.

## Phase 4 - Verify

15. Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. Fix every error.
    Run `astryx doctor` again. Start `npm run dev` and open each screen at 390px and 1280px
    wide, in dark and light. Check sign-in, onboarding, creating an interview, the voice room
    and results.
16. Report one line per screen: done, or skipped and why. Say what you could not check (for
    example the live microphone and LiveKit avatar flows).

## Known risks

- Astryx CLI is 0.7.x (pre-1.0). Props can change, so read each component before using it.
- The interview rooms have no matching Astryx template. That is the riskiest screen group.
- Astryx and the old global CSS may clash while both are loaded. Test this in Phase 1.
- `tests/contrast.test.ts` reads the repo's own CSS. Replace it with a check against the
  Astryx theme if you want an accessibility gate back.

Do not change anything outside the UI layer.