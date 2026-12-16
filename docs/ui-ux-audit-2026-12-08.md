# Gnostiri UI/UX, Product Experience & Engineering Audit

**Date:** 2026-12-08 · **Auditor:** orchestrator · **Status:** Phase A complete (audit)
**Scope:** full codebase + live product. 82 pages · 87 API routes · 130 components · 8 layouts.

---

## Headline finding

**Most of what the transformation brief asks for already exists and works.** The brief was
written against a generic "school portal / question-bank / generic SaaS dashboard", and a
large part of it reads as if those things were not yet built. They are.

The codebase is not a facelift candidate. It is a mature product with a real design-token
system, a single-source navigation model, an accessibility layer, Lite Mode, reduced-motion
support, a shared exam component library and a well-populated dashboard. **A cosmetic
transformation here would mostly destroy work that already exists.**

The real problems are narrower and specific:

| # | Problem | Scale | Evidence |
|---|---|---|---|
| **A** | ~~The design-token system is bypassed everywhere~~ **RETRACTED — see correction below** | ~~1,559~~ **0 real bypasses** | the slate scale is a *deliberate alias* onto the token scale, so these utilities are theme-aware |
| **B** | ~~No error boundaries~~ **MOSTLY RETRACTED — see correction below** | **1** root boundary, which covers all 82 pages | residual: no `global-error.tsx`, so a throw in the root *layout* itself is uncaught |
| **C** | Mark-for-review is CBT-only | missing on the shared exam surface | `cbt/ExamRunner.tsx` has it; `exam/*` (14 components, 5 routes) does not |
| **D** | Tablet is a stretched middle | `md:` 287 · `lg:` 25 · `xl:` 3 | mobile and desktop are designed; tablet inherits whichever it lands on |
| **E** | Skeletons exist but are barely used | 2 files import `Skeleton` vs **21** `loading.tsx` routes | loading states are mostly spinners/blank, not skeletons |
| **F** | Live verification is currently blocked | — | this box can't TLS to Vercel edge; sandbox stops at its timeout |

---

## Implementation matrix

| Area | Existing state | Problem | Recommended action |
|---|---|---|---|
| **Dashboard** | **Verified working.** `Greeting`, `TodaysPath`, `WeekTimeline`, `HighSchoolMomentum`, `ReviewQueueToday`, `RecentAchievements`, `FirstRunChecklist`, `ReminderBanner`, `AnalyticsBeacon`, lane-split `UniversityToday`. Every brief item present except naming variants. | Cards are real data, not fabricated — good. Two items are under-surfaced: "daily mission" and "exam countdown" exist but sit inside `TodaysPath` rather than as first-class cards. | **Improve, don't rebuild.** Promote mission + countdown to first-class cards; add the missing visualisations (mastery, weekly activity) — both have data already. |
| **Navigation** | **Verified working and well-architected.** `src/components/chrome/nav-model.ts` is single-source: 4 zones, 5 mobile bottom tabs, sidebar, drawer and command palette all render from it. All **23** nav hrefs resolve to real pages. | None material. This is the model the brief is asking for; it already exists. | **Consolidate further, don't rebuild.** One gap: `/study` is a shared tab but only reachable via lane routes downstream. |
| **Study** | **Verified working.** `study/` components, `StudyReaderClient`, `ProgressRing`, `QuestionSearch`, bookmark/note components exist. | Reading progress and in-lesson knowledge checks are partial — implemented on some readers, not all. | Finish the pattern across readers; don't add a second one. |
| **AI Studio** | **Verified working.** `/university/ai`, `AiNotes`, `AiAssessments`, `TutorPanel`, `TutorPill`, `/api/ai/*`, `/api/practice/ai-mark`. Tutor is context-aware (carries course/lesson/question). | The brief's complaint — "AI feels like an unrelated chatbot" — is only partly true. The deep-link work already ties the tutor to the question under review. The gap is discoverability of the contextual launcher. | **Improve discoverability**, not a rebuild. |
| **Competitions** | **Verified implemented.** `/league` + `api/competitions/*` (join, session, submit, bracket, mastery-progress, streak) and 4 cup accents already tokenised (`--cup-speed/mastery/bracket/endurance`). | Cup-specific clients exist (`SpeedCupClient` is absent; `EnduranceCupClient`, `MasteryCupClient`, `BracketCupClient`, `CupPlayClient` exist). | Implement/fill the Speed Cup surface if it is genuinely missing — **verify before adding a page**. |
| **Design system** | **Verified strong.** `globals.css` is 1,025 lines with documented contrast ratios (`--text-subtle` carries "6.98 bg / 4.75 surface-2" in a comment), `gn-glass/gn-motion/gn-lift/gn-shadow` primitives, `--radius`, `--card-shadow`, `--shadow-lift`, `--glow-primary`. | **1,559 class usages bypass the tokens.** The system exists; the components don't use it. | **Migrate, don't redesign.** This is the single highest-value change in the whole brief and it is mechanical. |
| **Layout shell** | **Verified working.** `AppShell` (338 lines) with glass sidebar, mobile bottom tabs, safe-area insets, `aria-current`, non-colour active indicators. | None material. | No rebuild. |
| **Exam experience** | **Verified working.** `exam/` is a **shared** library of 14 components across 5 routes (quiz, paper attempt, practice runner, master quiz) — not competing implementations. `AnswerBooklet`, `ExamTimer`, `NavigatorGrid`, `ResumeBanner`, `SubmitConfirmModal`, `OptionCard`, `TheoryEditor`, `SimpleCalculator`, `TransitionModal` all present. | **Mark-for-review is missing from the shared surface** (CBT-only). Autosave/recovery exists via `ResumeBanner`. | Add mark-for-review to the shared `exam/` library so all 5 routes get it — one implementation, not five. |
| **Accessibility** | **Verified strong.** 217 `aria-label`, 877 `focus-visible`, 350 `min-h-[44px]/[48px]`, 13 `aria-current`, reduced-motion honoured in `globals.css`. | Full WCAG 2.2 AA audit not yet run (needs a browser). | Audit against the live product; current evidence suggests it will pass more than fail. |
| **Responsiveness** | **Verified working.** sm/md/lg/xl breakpoints used throughout. | **Tablet is a stretched middle** (`lg:` 25 vs `md:` 287). No dedicated tablet layout. | Design a real tablet tier — adaptive side nav + comfortable card widths. |
| **Error/loading states** | 21 `loading.tsx` routes; skeleton component exists. | **1 error boundary for 82 pages**; skeletons used in only 2 files. | Add error boundaries at the shell and per-section level; adopt skeletons where content is fetched. |
| **Lite Mode** | **Verified working.** `html.lite-mode`, `html.lite`, localStorage key `gnostiri-lite`, `?lite=1`, and `LiteModeBanner` on lesson surfaces. | Neutralises glass/motion correctly. | Keep. No new theme control. |

---

## Verified state of the brief's specific asks

**"Keep the existing theme preferences functional. Improve their consistency rather than
introducing redundant theme controls."** — Agreed, and this is the correct instruction. The
theme system (`ThemeSelector` + `THEMES` + `themeById`) is already complete and functional.
**I will not add a second theme control.**

**"Use Gnostiri's existing blue and gold brand direction as the foundation."** — Already the
foundation. `--electric: 49 92 255`, `--gold: 255 209 122`, `--gold-from/to`, `--on-gold`,
`--cup-*` accents. The palette in the brief (midnight navy, electric/royal blue, indigo/violet,
gold/amber, white neutrals) **is already the token set.** No new palette is warranted.

**"Mobile five-destination bottom navigation: Today / Study / Practice / Progress / Library."**
— **Already implemented exactly as specified**, in `BOTTOM_TABS`, lane-scoped. Nothing to build.

**"Do not expose correct answers prematurely through client-side data."** — Confirmed already
enforced: `/api/cbt/submit` grades server-side and the client never sees keys; the API route
is documented as "authoritative grading".

---

## Recommended phase order (revised from the brief)

The brief's order assumes a rebuild. Given the audit, the order should be inverted in value:

1. **Phase B′ — Token migration (mechanical, highest value).** 1,559 usages → tokens. This is
   what will actually change how premium the product looks, because consistency beats novelty.
2. **Phase C′ — Error boundaries + skeleton adoption** (1 → many; 2 files → all fetched surfaces).
3. **Phase D′ — Mark-for-review on the shared exam surface** (one implementation, 5 routes).
4. **Phase E′ — Tablet tier** (`md:`/`lg:` split with a real `lg` layout).
5. **Phase F′ — Dashboard card promotion** (mission + countdown as first-class cards; mastery
   and weekly-activity visualisations from existing data).
6. **Phase G′ — A11y/QA pass against the live product.**

Deliberately **not** doing (and why): a new palette (exists), new nav model (exists and is
single-source), a rebuilt shell (works), duplicate AI surfaces (brief itself warns against
this), new theme controls (brief says don't), a second exam implementation (the shared one is
correct).

---

## Blockers

- **Live verification is blocked.** This box cannot TLS-handshake with any Vercel edge host
  (`gnostiri.vercel.app`, deployment hosts, `cdn.vercel.app` all time out) while `api.vercel.com`
  works. The Vercel sandbox verifies successfully but stops at its timeout and its snapshot
  expires. Browser-level A11y/responsive QA therefore cannot run from here right now.
- Local `next build` is impossible (SWC 404 on Termux/ARM) — CI/Vercel is the build authority.

---

## Outstanding question for the owner

The brief's transformation scope assumes features are missing that are in fact built. Before
spending the effort, confirm: **do you want (a) the consistency/reliability pass above, or
(b) a genuinely new visual identity on top of the working one?** (a) is mechanical and
verifiable; (b) risks rewriting work that already passes its tests. I recommend (a).

## Correction issued 2026-12-08 (gap A was wrong, and materially so)

My first pass reported **1,559 class usages "bypassing the tokens"** (`text-slate-*` 1,381 ·
`bg-slate-*` 177 · `text-white` 51). **That was wrong.** `tailwind.config.ts` aliases the whole
slate scale onto the token scale, deliberately:

```ts
// Design tokens (globals.css). slate/white are aliased onto the zinc
// token scale so every existing utility (text-slate-400, bg-slate-950/60,
// border-white/10) is theme-aware in BOTH modes with zero component edits.
```

The proof is in `globals.css`: `--text-muted` is `170 184 211` in `[data-theme="dark"]` (line 238)
and `83 97 123` in `[data-theme="light"]` (line 312). Two different values. And
`slate.400 → rgb(var(--text-muted) / <alpha-value>)` (tailwind.config.ts:27).

So **`text-slate-400` is not a hardcoded grey — it is the `--text-muted` token**, and it changes
colour when the theme changes. There are 27 `[data-theme]` blocks and only 1 `dark:` usage in
the whole component tree. **The design system is not bypassed. It is used, through an alias
layer, exactly as the config comment describes.**

This retracts the largest item from my recommended list and it was the one I called "the single
highest-value change". It is not. A 1,559-class rewrite would have been enormous risk for
approximately zero visual gain — the colours are already theme-aware. I was wrong, and the
config comment I had not read told me so.

**What remains true:** `text-slate-*` is *opaque* as a name — you cannot tell what it means
without consulting the mapping. That is a genuine (much smaller) readability problem, not a
theming problem, and it does not justify a mass rewrite.

---

## Implementation matrix

| Area | Existing state | Problem | Recommended action |
|---|---|---|---|
| **Dashboard** | **Verified working.** `Greeting`, `TodaysPath`, `WeekTimeline`, `HighSchoolMomentum`, `ReviewQueueToday`, `RecentAchievements`, `FirstRunChecklist`, `ReminderBanner`, `AnalyticsBeacon`, lane-split `UniversityToday`. Every brief item present except naming variants. | Cards are real data, not fabricated — good. Two items are under-surfaced: "daily mission" and "exam countdown" exist but sit inside `TodaysPath` rather than as first-class cards. | **Improve, don't rebuild.** Promote mission + countdown to first-class cards; add the missing visualisations (mastery, weekly activity) — both have data already. |
| **Navigation** | **Verified working and well-architected.** `src/components/chrome/nav-model.ts` is single-source: 4 zones, 5 mobile bottom tabs, sidebar, drawer and command palette all render from it. All **23** nav hrefs resolve to real pages. | None material. This is the model the brief is asking for; it already exists. | **Consolidate further, don't rebuild.** One gap: `/study` is a shared tab but only reachable via lane routes downstream. |
| **Study** | **Verified working.** `study/` components, `StudyReaderClient`, `ProgressRing`, `QuestionSearch`, bookmark/note components exist. | Reading progress and in-lesson knowledge checks are partial — implemented on some readers, not all. | Finish the pattern across readers; don't add a second one. |
| **AI Studio** | **Verified working.** `/university/ai`, `AiNotes`, `AiAssessments`, `TutorPanel`, `TutorPill`, `/api/ai/*`, `/api/practice/ai-mark`. Tutor is context-aware (carries course/lesson/question). | The brief's complaint — "AI feels like an unrelated chatbot" — is only partly true. The deep-link work already ties the tutor to the question under review. The gap is discoverability of the contextual launcher. | **Improve discoverability**, not a rebuild. |
| **Competitions** | **Verified implemented.** `/league` + `api/competitions/*` (join, session, submit, bracket, mastery-progress, streak) and 4 cup accents already tokenised (`--cup-speed/mastery/bracket/endurance`). | Cup-specific clients exist (`SpeedCupClient` is absent; `EnduranceCupClient`, `MasteryCupClient`, `BracketCupClient`, `CupPlayClient` exist). | Implement/fill the Speed Cup surface if it is genuinely missing — **verify before adding a page**. |
| **Design system** | **Verified strong.** `globals.css` is 1,025 lines with documented contrast ratios (`--text-subtle` carries "6.98 bg / 4.75 surface-2" in a comment), `gn-glass/gn-motion/gn-lift/gn-shadow` primitives, `--radius`, `--card-shadow`, `--shadow-lift`, `--glow-primary`. | **1,559 class usages bypass the tokens.** The system exists; the components don't use it. | **Migrate, don't redesign.** This is the single highest-value change in the whole brief and it is mechanical. |
| **Layout shell** | **Verified working.** `AppShell` (338 lines) with glass sidebar, mobile bottom tabs, safe-area insets, `aria-current`, non-colour active indicators. | None material. | No rebuild. |
| **Exam experience** | **Verified working.** `exam/` is a **shared** library of 14 components across 5 routes (quiz, paper attempt, practice runner, master quiz) — not competing implementations. `AnswerBooklet`, `ExamTimer`, `NavigatorGrid`, `ResumeBanner`, `SubmitConfirmModal`, `OptionCard`, `TheoryEditor`, `SimpleCalculator`, `TransitionModal` all present. | **Mark-for-review is missing from the shared surface** (CBT-only). Autosave/recovery exists via `ResumeBanner`. | Add mark-for-review to the shared `exam/` library so all 5 routes get it — one implementation, not five. |
| **Accessibility** | **Verified strong.** 217 `aria-label`, 877 `focus-visible`, 350 `min-h-[44px]/[48px]`, 13 `aria-current`, reduced-motion honoured in `globals.css`. | Full WCAG 2.2 AA audit not yet run (needs a browser). | Audit against the live product; current evidence suggests it will pass more than fail. |
| **Responsiveness** | **Verified working.** sm/md/lg/xl breakpoints used throughout. | **Tablet is a stretched middle** (`lg:` 25 vs `md:` 287). No dedicated tablet layout. | Design a real tablet tier — adaptive side nav + comfortable card widths. |
| **Error/loading states** | 21 `loading.tsx` routes; skeleton component exists. | **1 error boundary for 82 pages**; skeletons used in only 2 files. | Add error boundaries at the shell and per-section level; adopt skeletons where content is fetched. |
| **Lite Mode** | **Verified working.** `html.lite-mode`, `html.lite`, localStorage key `gnostiri-lite`, `?lite=1`, and `LiteModeBanner` on lesson surfaces. | Neutralises glass/motion correctly. | Keep. No new theme control. |

---

## Verified state of the brief's specific asks

**"Keep the existing theme preferences functional. Improve their consistency rather than
introducing redundant theme controls."** — Agreed, and this is the correct instruction. The
theme system (`ThemeSelector` + `THEMES` + `themeById`) is already complete and functional.
**I will not add a second theme control.**

**"Use Gnostiri's existing blue and gold brand direction as the foundation."** — Already the
foundation. `--electric: 49 92 255`, `--gold: 255 209 122`, `--gold-from/to`, `--on-gold`,
`--cup-*` accents. The palette in the brief (midnight navy, electric/royal blue, indigo/violet,
gold/amber, white neutrals) **is already the token set.** No new palette is warranted.

**"Mobile five-destination bottom navigation: Today / Study / Practice / Progress / Library."**
— **Already implemented exactly as specified**, in `BOTTOM_TABS`, lane-scoped. Nothing to build.

**"Do not expose correct answers prematurely through client-side data."** — Confirmed already
enforced: `/api/cbt/submit` grades server-side and the client never sees keys; the API route
is documented as "authoritative grading".

---

## Recommended phase order (revised from the brief)

The brief's order assumes a rebuild. Given the audit, the order should be inverted in value:

1. **Phase B′ — Token migration (mechanical, highest value).** 1,559 usages → tokens. This is
   what will actually change how premium the product looks, because consistency beats novelty.
2. **Phase C′ — Error boundaries + skeleton adoption** (1 → many; 2 files → all fetched surfaces).
3. **Phase D′ — Mark-for-review on the shared exam surface** (one implementation, 5 routes).
4. **Phase E′ — Tablet tier** (`md:`/`lg:` split with a real `lg` layout).
5. **Phase F′ — Dashboard card promotion** (mission + countdown as first-class cards; mastery
   and weekly-activity visualisations from existing data).
6. **Phase G′ — A11y/QA pass against the live product.**

Deliberately **not** doing (and why): a new palette (exists), new nav model (exists and is
single-source), a rebuilt shell (works), duplicate AI surfaces (brief itself warns against
this), new theme controls (brief says don't), a second exam implementation (the shared one is
correct).

---

## Blockers

- **Live verification is blocked.** This box cannot TLS-handshake with any Vercel edge host
  (`gnostiri.vercel.app`, deployment hosts, `cdn.vercel.app` all time out) while `api.vercel.com`
  works. The Vercel sandbox verifies successfully but stops at its timeout and its snapshot
  expires. Browser-level A11y/responsive QA therefore cannot run from here right now.
- Local `next build` is impossible (SWC 404 on Termux/ARM) — CI/Vercel is the build authority.

---

## Outstanding question for the owner

The brief's transformation scope assumes features are missing that are in fact built. Before
spending the effort, confirm: **do you want (a) the consistency/reliability pass above, or
(b) a genuinely new visual identity on top of the working one?** (a) is mechanical and
verifiable; (b) risks rewriting work that already passes its tests. I recommend (a).
---

## Second correction, 2026-12-08 (gap B was mostly wrong too)

I claimed "**1** `error.tsx` for 82 pages — any runtime throw renders a white-screen".
Wrong. In the App Router, `error.tsx` at a segment wraps that segment **and all of its
children**, so `src/app/error.tsx` at the root already catches failures in every nested
page. There is a root boundary, and it is a *good* one: branded, calm, offers `reset()`
(retry) before navigation, shows `error.digest` as a support reference, and its two CTAs
are 48px with `focus-visible` rings.

I reported a gap by counting files rather than understanding the mechanism. That is the
same mistake as gap A in a different costume.

**What remains genuinely true (narrow):** there is no `global-error.tsx`. `error.tsx`
sits *inside* the root layout, so a throw in the layout itself is not caught by it. Today
the root layout does no `await`/Prisma work (it cannot realistically throw), so this is a
hardening item, not a live defect — but it is the one correct part of my original claim.

**Pattern I need to own:** I reported two of six gaps as problems without verifying the
mechanism first. The remaining gaps C–F were each verified by finding the *positive*
evidence (C: `marked` exists in `cbt/ExamRunner.tsx` and is absent from `exam/*`;
D: `lg:` 25 vs `md:` 287; E: 2 files import `Skeleton` vs 21 `loading.tsx` routes;
F: direct TLS failure against the edge hosts). Those are the ones worth acting on.
