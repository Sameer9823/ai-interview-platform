# UI redesign prompt

The brief this redesign was built from. Kept here so the next change starts from the same rules.

```
Redesign the UI/UX of the AI voice interview app (Next.js 16 App Router, plain CSS in app/*.css,
no new dependencies). Keep all logic, routes and API contracts unchanged.

Skills to apply: landing-page-design (landing), ui-ux-pro-max (system, a11y, layout),
emil-design-eng + animate (motion).

Design system (extend the existing tokens in app/globals.css, do not fork it)
- Dark, calm, focused. One accent (--accent) used only for live state (speaking, listening,
  current step). One primary call to action per screen.
- One typeface (Manrope). Body 16px, line height 1.5, measure under 70ch. Tabular numerals
  for timers and scores.
- Spacing on a fixed scale. Touch targets at least 44px. Contrast at least 4.5:1 in both themes.
- No emoji icons: one icon set, one stroke weight.

Motion rules
- Animate only transform and opacity. Strong ease-out for entrances, short durations
  (press 140ms, UI 200ms, enter 280ms, exit 160ms). Never ease-in. Never scale from 0.
- Press feedback scale(0.97). Hover effects only under (hover:hover) and (pointer:fine).
- Looping motion only to show live state, and it stops under prefers-reduced-motion.
- No animation on things used constantly (timer ticks, typing, keyboard actions).
- Marketing motion (landing page) may run 700 to 800ms on the drawer curve.

Screens
1. Landing: one promise, one CTA, how it works in 3 steps, who it is for, trust, FAQ, final CTA.
2. Sign in / Sign up.  3. Dashboard.  4. New interview (single screen, advanced options hidden).
5. Live room (realtime and classic).  6. Results and history (score first).

Quality bar: works at 375, 768, 1024, 1440px; keyboard and screen reader usable;
tsc, vitest, eslint and next build all pass.
```
