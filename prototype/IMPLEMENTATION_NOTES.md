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

The app is a single page with hash routes (`#/university/tutor`), so the built `dist/` can be served from any static host or sub-path (`npm run preview` serves it on port 4173). Open it through a server rather than by double-clicking `dist/index.html`: Chrome refuses to load web fonts from `file://`.

## How the prototype is organised

| Path | What it holds |
| --- | --- |
| `src/main.tsx` | Provider stack: store → router → overlays → toasts → review frame → shell → error boundary → routes |
| `src/routes.tsx` | Every route in one table: `/`, `/:division`, `/:division/:cap`, `/settings`, `/system` |
| `src/screens/` | One file per route: front door, three division homes, settings, the system page, and one workspace per capability |
| `src/components/` | The shared components every screen is built from |
| `src/components/shell/` | Navigation model, app shell, command palette, review frame |
| `src/components/ai/` | The AI's surfaces: trace, proposal, citation, ask |
| `src/components/workspace/` | The workspace frame: header, context picker, split panes |
| `src/data/` | Typed fixtures (see below) |
| `src/lib/` | Store, AI task runner, knowledge helpers, tutor judge, router, accessibility, utilities |
| `src/styles/` | Tokens and shared surfaces |
| `src/assets/` | Gnostiri Math, the operators font, the mark |

## What is real and what is simulated

**Real in the browser, and kept in `localStorage` (`gnostiri.proto.v2`).** Theme, reduced-motion and Lite-mode choices, text size, the decisions made on AI proposals and the activity log. Everything is reset by `/settings` except theme, motion, Lite and text size. The forced data state, the AI's availability and focus mode are deliberately *not* persisted: a reload always opens in Normal, Ready, unfocused. The app makes no request for data.

**Simulated.** Everything that would come from a server is a fixture in `src/data`, shaped by `types.ts`: one worked example per division — a tutor problem, a lecture, a PDF with paragraph-level sources, a transcript, a note set, a research matrix, a concept graph (13 concepts in the university map) and a timed sitting — plus 27 question candidates and nine contexts (three exams, three courses, three Discovery topics).

The AI is scripted, and honestly so:

- `lib/ai.tsx` runs a task as labelled steps with an activity timeline you can stop, and reports Ready or Offline from the review bar's control.
- The Tutor's verdicts come from `judge()` in `lib/tutor.ts` — keyword groups, trap words and an "unsure" path for thin answers — with Socratic hints instead of answers.
- `AskBox` answers only when at least two keyword groups are hit on the page and the score clears 0.5; otherwise it abstains and says why.
- Every proposal, verdict and citation is drawn from the fixture in view. Nothing in the fixtures represents a real student, lecturer, result or paper: names, codes and questions are plausible and original.

**Prototype-only scaffolding.** The bar at the top (`ReviewFrame`) sets the viewport preset (Auto, Mobile 390×844, Tablet 820×1180, Desktop 1280×800), the theme, the forced data state, the AI's availability, motion, Lite and text size. Its "Design system" button opens `#/system`. None of this ships. The `/settings` page is a prototype of the product's settings page.

## Decisions worth knowing about

- **Container queries, not media queries.** The app always lives inside a frame element, and every breakpoint is a container query on it (`@tablet`, `@laptop`, `@desktop`). This is what allows the same running app to be shown at phone, tablet and desktop widths. In production the frame is the document, so the same classes keep working with no change.
- **Hash routes.** A standalone static app needs no server rewrite rules. The route table is one-to-one with Next.js routes (see below).
- **The review frame always applies a transform.** A transformed ancestor is the containing block for `position: fixed` descendants, which keeps every overlay inside the simulated device. Without it, dialogs and sheets escaped to the viewport in Auto mode.
- **Overlays never live inside a scrolling container.** The rail's division switcher sits above the scrolling nav list, not in it, and each popover measures its trigger in a layout effect before paint, then clamps itself inside the viewport. A panel nested in an `overflow` region is clipped; a panel positioned only by `right-0` hangs off the left edge. Both were real bugs, and the structure now prevents them.
- **The collapsed rail's tooltip is drawn once, beside the rail.** A tip inside each scrolling link is clipped to a sliver; one tip positioned against the rail is not, and it shows on hover and on `:focus-visible` alike.
- **Forced states.** `store.tsx` always starts at `dataState: "normal"` and `aiState: "ready"`; the loading, empty, error and offline states are reached through the review bar.
- **One live region, one inert shell.** `announce()` writes to a single polite region (`#gn-live`); while a modal is open the rest of the shell is marked `inert`, so neither the keyboard nor a screen reader can leave the dialog.
- **Mathematical operators ship as a font.** Inter, Inter Tight, JetBrains Mono and Newsreader do not contain `→ √ ∝ ≈ ≠ ≡ ≤ ≥ ⌈ ⌉`, and a system fallback is a different face on every device and nothing on some. `src/assets/gnostiri-math.woff2` is a 3 kB font with those ten glyphs, drawn by `tools/build-math-font.py` (Python, fontTools and skia-pathops; not needed to run the app). `base.css` declares it with a `unicode-range`, after each main face in the font stacks. Regenerate with `.venv/bin/python tools/build-math-font.py` after editing the script.
- **Motion gate.** `useMotionOK()` in `lib/store.tsx` mirrors production's `src/lib/motion.ts`: the OS setting and the in-app switches all stop motion. Staged traces and streaming text deliver whole when motion is off.

## Routes: prototype to production

The prototype's URL is the production URL with `#` in front. The production column is what the existing Next.js app already ships; "proposed" means no route exists yet and this screen names where it should go.

| Prototype | Production | Screen |
| --- | --- | --- |
| `#/` | `/` (proposed) | Division chooser |
| `#/highschool` | `/highschool` | High School home |
| `#/university` | `/university` | University home |
| `#/discovery` | `/discovery` | Discovery home |
| `#/{dest}/tutor` | `/tutor` + `/api/tutor` | The Tutor (one global route) |
| `#/{dest}/notes` | `/university/ai` + `/api/ai/notes/**` | Intelligent Notes (AI Studio) |
| `#/{dest}/questions` | `/practice` + `/api/question-sets/**`, `/api/questions/search` | Question Generator |
| `#/highschool/assess`, `#/university/assess` | `/cbt`, `/university/ai` + `/api/cbt/**`, `/api/assessments/simulate`, `/api/ai/assessments/**` | Assessments |
| `#/{dest}/knowledge` | `/university/[course]/concepts` + `/api/mastery/**` (High School and Discovery proposed) | Knowledge map |
| `#/university/pdf` | `/library`, `/library/[id]` + `/api/documents/**` | PDF Intelligence (documents live in the library) |
| `#/university/lecture` | provisioned only — `AiTranscriptionSession` exists, no route uses it | Lecture Transcription |
| `#/university/professor`, `#/discovery/professor` | proposed — no route exists | The lecture board |
| `#/university/research` | proposed — no route exists | Research Assistant |
| `#/settings` | `/settings` | Settings |
| `#/system` | none | Design-system reference (prototype only) |

Production also ships screens this prototype has not reached yet: `/university/choose`, `/university/revision`, `/university/transcript`, `/university/[course]/{exams,quiz}`, `/study` and `/study-plan`.

Where a capability exists in more than one division (the Tutor, notes, questions, the map), it is one component with a different context, not a second feature — the same rule production follows.

## What would need to be built to ship this

1. **Routes and data.** The route table above, with real queries behind each screen. The fixtures in `src/data/types.ts` are the proposed shapes.
2. **Tokens.** Port `src/styles/tokens.css` into the app's `src/app/globals.css` and map the Tailwind names in `tailwind.config.ts`. Token names were chosen to match the app's existing names wherever the meaning is the same, so the port is mostly additive.
3. **Components.** `src/components/ui.tsx`, `controls.tsx` and `overlay.tsx` are dependency-free (React and `lucide-react` only) and can be copied as they are.
4. **Fonts.** Keep the four stacks as they are — Inter Tight, Inter, Newsreader and JetBrains Mono from Fontsource — with `gnostiri-math.woff2` and its `unicode-range` after each main face.
5. **The AI.** Replace the scripted engines with real endpoints: `lib/ai.tsx`'s task runner onto the streaming APIs (`/api/tutor`, `/api/ai/**`), `AskBox`'s keyword grounding onto real retrieval, `judge()` onto real evaluation. Keep `Trace`, `Proposal`, `AskBox` and `Cite` unchanged — they are the UI contract for whatever the model returns, including abstention.
6. **Motion.** Use the app's own `useMotionOK()` in place of the prototype's copy.

## Deliberately not done

- **No new runtime dependencies.** Beyond React, `lucide-react` and Tailwind the prototype adds only Fontsource font packages. There is no motion library, no icon library beyond Lucide, no component library. Gnostiri Math is an asset, not a package.
- **No changes to production code.** Nothing outside `prototype/` was modified for this work.
- **No real accounts, payments or content.** See "What is real and what is simulated".

## Known limits

- **Mathematical operators are one weight.** Gnostiri Math is a single regular weight, so an operator in semibold text is lighter than the words around it. It is the right weight for body text, formulas and code, which is where every operator in the fixtures appears.
- **Narrow phones are untested.** The sweeps were run at 390, 820, 1024–1280 and 1280. The review presets are 390×844, 820×1180 and 1280×800. 360px-wide Android phones and 320px-wide devices were not checked; the phone layout is fluid and has no fixed widths, but that is an expectation, not a measured result.
- **No automated test suite.** Verification was by typecheck, production build, the contrast audit and scripted headless-browser runs (see below). Those scripts are not part of the prototype.

## Verification record

| Check | Result |
| --- | --- |
| `npm run typecheck` | Clean |
| `npm run build` | Passes: 1,636 modules, 521 kB of script (152 kB gzip) and 55.64 kB of CSS (11.46 kB gzip) |
| `node tools/contrast.mjs` | 238 pairs checked, 0 below floor |
| Route captures | 19 routes × 3 widths (390, 820, 1280) × 2 themes = 114 screenshots; no console errors or warnings |
| Interaction flows | 34 scripted screenshots: tutor verdicts and hints, notes, questions, the assessment challenge, the knowledge map with keyboard and bridge, PDF answer and abstention, research cells, lecture, palette, activity timeline, forced loading/empty/error, offline, the phone menu and phone map, practice persistence — no failures, no console errors |
| State and breakpoint checks | 6/6: practice stays checked across four widths, the activity panel closes when a link in it is followed, the ask box empties after an answer |
| Knowledge map sweep | 390, 820, 1100, 1280: the selected concept is kept in view, no node box leaves the plate, no console errors |
| Laptop sweep | 8 workspaces × 6 widths (820–1280): no horizontal overflow, no control under 30px in the content or the rail, rail 76px until 1280 then 272px |
| Overlay probes | Popovers stay inside the viewport at 390, 820, 1024 and 1280; the rail's tips appear on hover and on keyboard focus and clear on leave |
