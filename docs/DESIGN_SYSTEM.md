# Design system

Look: calm, dark and focused, built for one job: practising an interview out loud. Tokens live at the top of `app/globals.css`. Dark is the default, light is a toggle. Screen styles live in `app/ui.css` (the app) and `app/landing.css` (the landing page).

## Principles

- One typeface: Manrope. No italics. Weights 400, 500, 600 and 700 only.
- Flat backgrounds. No gradients behind content. The only gradient is the headline text on the landing page.
- One accent (`--accent`). It marks live state (speaking, listening, current step) and nothing else. The only filled control on a screen is the primary button.
- Text on the page never relies on colour alone (see the audit below).

## Tokens

Dark backgrounds are limited to `#000000`, `#181818`, `#1F1F1F`, `#272727` and `#313131`.

| Token | Dark | Light | Use |
|---|---|---|---|
| `--bg` | #000000 | #ffffff | Page |
| `--card` | #181818 | #fafafa | Cards and panels |
| `--fill` | #1f1f1f | #f5f5f5 | Inputs, inner surfaces, hover |
| `--raise` / `--raise2` | #272727 / #313131 | #ededed / #e5e5e5 | Raised and strongest surfaces |
| `--fg` | #fafafa | #0a0a0a | Body text, focus ring |
| `--mut` | #a3a3a3 | #525252 | Secondary text |
| `--line` / `--lineh` | #313131 / #4a4a4a | #e5e5e5 / #d4d4d4 | Borders, hover borders |
| `--field` | #737373 | #737373 | Input borders (3:1 minimum) |
| `--accent` / `--accentfg` | #ff7d0c / #0a0a0a | #c2410c / #ffffff | Live state and its label |
| `--good` `--warn` `--info` `--err` | green, amber, blue, red | darker equivalents | Status chips and text |

## Scales

- Type (px): 12, 14, 16, 18, 20, 24, 30, 36, 48, 60. Body is 16 on 24.
- Spacing (px): 2, 4, 8, 12, 16, 24, 32, 40, 48, 64, 80, 96.
- Radius: `--r-sm` 4, `--r-md` 6, `--r-lg` 8, `--r-xl` 12, `--r-2xl` 16, `--r-3xl` 24, and full for pills and circles. A shape nested close to its parent uses the parent radius minus the gap.

## Icons

Phosphor (regular weight, MIT). The paths live in `components/ui/icons.tsx` as an `Icon` component, so there is no icon dependency. Add an icon by copying its path from the Phosphor `core` package. Attribution is in `THIRD_PARTY_NOTICES.md`.

## Components

| Component | States | Accessibility notes |
|---|---|---|
| Button (`.btn`) | solid, outline `.o`, danger, large `.lg`, hover, active (scale .97), disabled | 44px minimum height. Hover only on devices that hover |
| `Icon`, `.ico-btn` | default, pressed | Icons are decorative. Icon buttons need an `aria-label` |
| Chip (`.chip`) | neutral, good, warn, bad, info, accent | Always carries text, never colour alone |
| Callout (`.callout`) | info, error | Errors use `role="alert"` and offer a retry |
| Skeleton, EmptyPanel, InlineError | loading, empty, error | Loading uses `role="status"`. Empty states give one next step |
| Pick cards (`.pick`, `.tagpick`) | unchecked, checked, focus | A real radio or checkbox sits inside the label |
| RunList | status chip, score, resume | Whole row is one link |
| Score ring and meters | animated draw | Ring and meters expose a text label |
| Live room | idle, connecting, listening, speaking, muted, error | Status is announced with `aria-live`. Ending asks for confirmation in a native dialog |

## Motion

App motion is fast and only moves `transform` and `opacity`: press 140ms, state change 200ms, entrance 280ms, exit 160ms. Entrances use `cubic-bezier(0.23, 1, 0.32, 1)`. Press feedback scales to 97%. Nothing scales from zero. Frequent things (the timer, typing, keyboard actions) are not animated. Loops exist only to show live state (interviewer speaking, microphone listening).

The landing page may be slower: 700 to 800ms on `cubic-bezier(0.32, 0.72, 0, 1)` for scroll reveals, the menu and the tagline.

Reduced motion removes movement and loops and keeps short fades and colour changes.

## Contrast (measured from the real CSS)

Run `npm run contrast`. The same checks are enforced by `tests/contrast.test.ts`. The script reads the dark block and the light block separately.

| Theme | Pair | Ratio | Needs | Result |
|---|---|---|---|---|
| dark | Body text on page | 20.12:1 | 4.5:1 | Pass |
| dark | Muted text on page | 8.33:1 | 4.5:1 | Pass |
| dark | Muted text on card | 7.04:1 | 4.5:1 | Pass |
| dark | Muted text on filled surface | 6.53:1 | 4.5:1 | Pass |
| dark | Highlight phrase on page | 18.33:1 | 4.5:1 | Pass |
| dark | Error text on page | 7.59:1 | 4.5:1 | Pass |
| dark | Link hover colour on page | 8.19:1 | 4.5:1 | Pass |
| dark | Button label on button | 18.97:1 | 4.5:1 | Pass |
| dark | Accent text on page | 8.19:1 | 4.5:1 | Pass |
| dark | Label on accent fill | 7.72:1 | 4.5:1 | Pass |
| dark | Success text on card | 10.19:1 | 4.5:1 | Pass |
| dark | Warning text on card | 10.64:1 | 4.5:1 | Pass |
| dark | Info text on card | 6.98:1 | 4.5:1 | Pass |
| dark | Error text on card | 6.42:1 | 4.5:1 | Pass |
| dark | Input border on page (UI component) | 4.43:1 | 3:1 | Pass |
| dark | Focus ring on page (UI component) | 20.12:1 | 3:1 | Pass |
| light | Body text on page | 19.8:1 | 4.5:1 | Pass |
| light | Muted text on page | 7.81:1 | 4.5:1 | Pass |
| light | Muted text on card | 7.49:1 | 4.5:1 | Pass |
| light | Muted text on filled surface | 7.17:1 | 4.5:1 | Pass |
| light | Highlight phrase on page | 6.85:1 | 4.5:1 | Pass |
| light | Error text on page | 6.47:1 | 4.5:1 | Pass |
| light | Link hover colour on page | 5.18:1 | 4.5:1 | Pass |
| light | Button label on button | 18.97:1 | 4.5:1 | Pass |
| light | Accent text on page | 5.18:1 | 4.5:1 | Pass |
| light | Label on accent fill | 5.18:1 | 4.5:1 | Pass |
| light | Success text on card | 4.81:1 | 4.5:1 | Pass |
| light | Warning text on card | 4.81:1 | 4.5:1 | Pass |
| light | Info text on card | 6.42:1 | 4.5:1 | Pass |
| light | Error text on card | 6.2:1 | 4.5:1 | Pass |
| light | Input border on page (UI component) | 4.74:1 | 3:1 | Pass |
| light | Focus ring on page (UI component) | 19.8:1 | 3:1 | Pass |

## Colour independence audit

| Meaning | Carried by colour | Also carried by |
|---|---|---|
| Field error | red text and border | "Error:" prefix, text message, `role="alert"` |
| Selected choice | border and fill | native checked control |
| Current page in sidebar | fill | `aria-current`, bold weight |
| Interview status | chip colour | chip text |
| Score | ring and meter colour | printed number |
| Who is speaking | orb colour | status text and transcript labels |

## Known debt

- Inline `style` attributes in TSX: 103. Most are one off margins in the older classic voice room and onboarding. Next step: spacing utility classes, then remove them.
- Hex colours in TSX: 0.
- The classic voice room (`voice-interview-room-client.tsx`) uses the shared `.vr-*` styles but still contains `alert()` calls and the old card components.
- The privacy page still mentions Settings and goals, which are not part of the app any more. It needs a content review.
