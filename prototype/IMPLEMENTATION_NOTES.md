# Implementation notes

This prototype is a standalone Vite + React + TypeScript application. It touches no production code, data, auth or deployment. It exists to be reviewed as a design and as a specification: the routes are the routes the product would ship with, the components are the components the product would build, and the tokens are the tokens the product would adopt. Nothing here is wired to a server.

- Design system: [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md)
- Route table: [`src/routes.tsx`](src/routes.tsx)
- Fixtures: [`src/data/`](src/data)
- Review tooling: [`tools/contrast.mjs`](tools/contrast.mjs)
- Operators font: [`tools/build-math-font.py`](tools/build-math-font.py)

## Running it

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck
npm run build      # typecheck, then a static build in dist/
```

The app is a single page with hash routes (`#/university`), so the built `dist/` can be served from any static host or sub-path (`npm run preview` serves it on port 4173). Open it through a server rather than by double-clicking `dist/index.html`: Chrome refuses to load web fonts from `file://`.

## How the prototype is organised

| Path | What it holds |
| --- | --- |
| `src/main.tsx` | Provider stack: store, router, overlays, toasts, review frame, shell, error boundary, routes |
| `src/routes.tsx` | Every route in one table |
| `src/screens/` | One file per route, grouped by destination |
| `src/components/` | The shared components every screen is built from |
| `src/components/shell/` | Navigation model, app shell, command palette, review frame |
| `src/components/tutor/` | The Tutor: panel, reply engine, per-context threads, streaming |
| `src/data/` | Typed fixtures: 67 questions, 5 courses with 12 lessons, 8 discovery topics with 16 lessons, 22 library items |
| `src/lib/` | Store, router, accessibility helpers, utilities |
| `src/styles/` | Tokens and shared surfaces |
| `src/assets/` | Meridian Math, the operators font |

## What is real and what is simulated

**Real in the browser, and kept in `localStorage` (`gnostiri.proto.v1`).** Theme, reduced-motion and Lite-mode choices, text size, saved and flagged items, completed lessons, hall registrations, group memberships, textbook requests, read and dismissed notifications, notes, league points and cup bests. The app makes no request for data.

**Simulated.** Everything that would come from a server is a fixture in `src/data`: the student, courses, lessons, questions, library, halls, groups, league standings and notifications. The Tutor's replies are generated locally by `src/components/tutor/engine.ts` from the fixture that is in view; it is a scripted demonstration of the interaction (modes, streaming, citations, follow-ups, quiz answers), not a model. Nothing in the fixtures represents a real student, lecturer, result or paper: course codes, names and questions are plausible and original.

**Prototype-only scaffolding.** The review bar at the top (`ReviewFrame`) sets the viewport preset (Auto, Mobile 390×844, Tablet 820×1180, Desktop 1280×800), the theme and a forced data state. Its "Design system" button opens `#/system`. None of this ships. The shell also has a `/settings` page that is a prototype of the product's settings page.

## Decisions worth knowing about

- **Container queries, not media queries.** The app always lives inside a frame element, and every breakpoint is a container query on it (`@tablet`, `@laptop`, `@desktop`). This is what allows the same running app to be shown at phone, tablet and desktop widths. In production the frame is the document, so the same classes keep working with no change.
- **Hash routes.** A standalone static app needs no server rewrite rules. The route table is one-to-one with Next.js routes (see below).
- **The review frame always applies a transform.** A transformed ancestor is the containing block for `position: fixed` descendants, which keeps every overlay inside the simulated device. Without it, dialogs and sheets escaped to the viewport in Auto mode.
- **Tutor threads live outside React.** `tutor/bus.ts` holds one thread per context id, `tutor/stream.ts` streams the reply, and the panel subscribes with `useSyncExternalStore`. A reply therefore survives closing and reopening the panel, and survives React's development double-mount. Do not move the streaming back into a `setTimeout` chain held in a ref with an unmount cleanup: that was the first implementation, and it silently dropped replies.
- **Forced data states.** `store.tsx` always starts at `dataState: "normal"`; the loading, empty and error states are reached through the review bar's Data control.
- **Mathematical operators ship as a font.** Inter, Inter Tight and JetBrains Mono do not contain `→ √ ∝ ≈ ≠ ≡ ≤ ≥ ⌈ ⌉`, and a system fallback is a different face on every device and nothing on some. `src/assets/meridian-math.woff2` is a 3 kB font with those ten glyphs, drawn by `tools/build-math-font.py` (Python, fontTools and skia-pathops; not needed to run the app). `base.css` declares it with a `unicode-range`, after each main face in the three font stacks. Regenerate with `.venv/bin/python tools/build-math-font.py` after editing the script.
- **Motion gate.** `useMotionOK()` in `lib/store.tsx` mirrors production's `src/lib/motion.ts`: the OS setting and the in-app switches all stop motion. The Tutor's streaming delivers the whole reply at once when motion is off.

## Routes: prototype to production

The prototype's URL is the production URL with `#` in front. The production column is a proposal for where each screen would live in the existing Next.js app; it is not a description of the current app.

| Prototype | Production (proposed) | Screen |
| --- | --- | --- |
| `#/` | `/` | Destination chooser |
| `#/highschool` | `/highschool` | High School home: countdown, readiness, sprint |
| `#/highschool/practice` | `/highschool/exams` | Past-question practice |
| `#/highschool/mock` | `/cbt` | Timed mock sitting |
| `#/highschool/league` | `/league` | League cups and standings |
| `#/highschool/library` | `/library` (High School lane) | Past questions and revision notes |
| `#/highschool/library/:id` | `/library/:id` | Library reader |
| `#/university` | `/university` | Today: what is due, what is next |
| `#/university/courses` | `/university` (courses view) | Course list |
| `#/university/course/:code` | `/university/:course` | One course |
| `#/university/course/:code/lesson/:id` | `/university/:course/lesson/:id` | Lesson reader |
| `#/university/library` | `/library` (University lane) | Course library |
| `#/university/library/:id` | `/library/:id` | Library reader |
| `#/university/community` | `/university/community` | Study groups |
| `#/university/hall` | `/university/hall` | Examination halls |
| `#/discovery` | `/discovery` | Discovery home |
| `#/discovery/explore` | `/discovery/explore` | Explore topics |
| `#/discovery/topic/:slug` | `/discovery/:topic` | One topic |
| `#/discovery/topic/:slug/lesson/:id` | `/discovery/:topic/lesson/:id` | Topic lesson |
| `#/discovery/paths` | `/discovery/paths` | Learning paths |
| `#/discovery/library` | `/library` (Discovery) | Open library |
| `#/discovery/library/:id` | `/library/:id` | Library reader |
| `#/settings` | `/settings` | Settings |
| `#/system` | none | Design system reference (prototype only) |

Where a capability exists in more than one destination (a library, a competition, the Tutor), it is one component with a different collection or context, not a second feature.

## What would need to be built to ship this

1. **Routes and data.** The route table above, with real queries behind each screen. The fixtures in `src/data/types.ts` are the proposed shapes.
2. **Tokens.** Port `src/styles/tokens.css` into the app's `src/app/globals.css` and map the Tailwind names in `tailwind.config.ts`. Token names were chosen to match the app's existing names wherever the meaning is the same, so the port is mostly additive.
3. **Components.** `src/components/ui.tsx`, `controls.tsx` and `overlay.tsx` are dependency-free (React and `lucide-react` only) and can be copied as they are.
4. **Fonts.** Keep the three font stacks as they are, with `meridian-math.woff2` and its `unicode-range` after each main face.
5. **The Tutor.** Replace `engine.ts` with the real streaming endpoint. Keep `bus.ts` (threads per context), `stream.ts` (streaming outside React) and the panel as they are.
6. **Motion.** Use the app's own `useMotionOK()` in place of the prototype's copy.

## Deliberately not done

- **No new dependencies.** The prototype adds none to the product: React, `lucide-react` and Tailwind only. There is no motion library, no icon library beyond Lucide, no component library. The operators font is an asset, not a package.
- **No changes to production code.** Nothing outside `prototype/` was modified for this work.
- **No real accounts, payments or content.** See "What is real and what is simulated".

## Known limits

- **Mathematical operators are one weight.** Meridian Math is a single regular weight, so an operator in semibold text is lighter than the words around it. It is the right weight for body text, formulas and code, which is where every operator in the fixtures appears.
- **Narrow phones are untested.** The sweep was run at 390px, 820px and 1440px. The review presets are 390×844, 820×1180 and 1280×800; the 1280px one was checked through the preset, not as a window width. 360px-wide Android phones and 320px-wide devices were not checked; the phone layout is fluid and has no fixed widths, but that is an expectation, not a measured result.
- **No automated test suite.** Verification was by typecheck, production build, the contrast audit and scripted headless-browser runs (screenshots at three widths in both themes, forced data states, and an interaction run covering the Tutor, quiz answers, the command palette, dialogs and sheets). Those scripts are not part of the prototype.

## Verification record

| Check | Result |
| --- | --- |
| `npm run typecheck` | Clean |
| `npm run build` | Passes: 1,634 modules, 482 kB of script (140 kB gzip) and 50 kB of CSS (10.6 kB gzip) |
| `node tools/contrast.mjs` | 170 pairs checked, 0 below floor |
| 25 routes × 3 widths (390, 820, 1440), dark theme | 75 screenshots; no console errors or warnings, no failed requests, every page has a heading, no horizontal overflow |
| 7 routes, light theme | No problems |
| Forced loading, empty and error states | 12 screenshots, no problems |
| Overlays under the Mobile, Tablet and Desktop presets | Every dialog, sheet and palette stays inside the device frame, takes focus and closes on Escape |
| Interaction run | No problems: Tutor replies stream and persist, quiz answers, command palette, dialogs and sheets |
| Production build served with `npm run preview` | All four font families load; no failed requests |
