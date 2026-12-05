# Competitive Audit & Elevation Plan — 2026-12-05

**Objective (owner directive):** audit top-tier study platforms, deconstruct their IA /
UI-UX / feature sets, find their structural weaknesses and friction, extract the proven
patterns, and elevate each one past the original — across UI/UX, structuring, features,
gating, design system, and settings.

**Method:** live fetches on 2026-12-05 (myschool.ng, passnownow.com, en.wikipedia.org
Khan Academy current 2026 revision; exampoint.net was unreachable — transport error) plus
repo cross-reference of Gnostiri's own IA (`src/components/chrome/nav-model.ts`,
`src/app/*`). The websearch integration was returning "cancelled" all session, so claims
below come from the fetched pages and the repo, not from search snippets. Every "Gnostiri
missing X" claim was verified by grep against `src/app`, not assumed.

---

## 1. The competitive set — two arenas

Gnostiri competes in **two** arenas at once:

- **A. Nigerian / West-African exam-prep incumbents** (the actual battlefield for the
  high-school lane): myschool.ng, passnownow.com, exampoint.net, schoolings.org, the
  JAMB CBT desktop software ecosystem (ExamKey and resellers), and WhatsApp/Telegram
  study groups.
- **B. Global study platforms** (the UX benchmark students know): Khan Academy
  (+Khanmigo), Quizlet, Anki, Duolingo, Brilliant, Photomath, Notion/Obsidian/RemNote.

## 2. Deconstruction

### 2a. Arena A — the incumbents

**myschool.ng (live, Dec 2026)** — "Nigeria's No1 students' resource website".
- **IA:** top nav `Study / Test / Chat / News / Connect / Shop / Dash`; homepage is a
  news carousel + "Take a test" CBT-simulator cards (generic CBT, JAMB, WAEC, NECO) +
  feed + hot stories + scholarships + store + marketplace + leaderboard + groups +
  forums. Study is one tab among seven; news and gossip sit above it.
- **Features that work:** per-exam CBT simulators with real past questions; a public
  leaderboard showing real JAMB scores (400/400); subject grid (~40 subjects); topic
  video lessons; store with time-based activations (₦1,500–₦3,000 for 3–12 months of
  CBT access); mobile app + desktop software downloads; JAMB news is genuinely
  authoritative (2027 novel, registration timelines).
- **Weaknesses / friction:** pay-per-activation model (each exam ecosystem gated
  separately, paid in cash at agents); desktop-software distribution (security trust +
  malware fear); no per-topic mastery map or weak-spot analytics — you get a score, not
  a diagnosis; no adaptive study plan; no AI tutor; no offline-first web app (it is an
  app/software download); homepage density is ad/carousel clutter; progress = "how many
  CBTs taken", not mastery.

**passnownow.com (live, Dec 2026)** — WordPress (Astra theme) learning platform.
- **IA:** class notes by school level (JSS1–SSS3, per subject) + past questions per exam
  (JSSCE / SSCE / UTME) + forums + chat room + career counselling + subscription plans
  + leaderboard.
- **Features that work:** full JSS→SSS class-note library; exam past questions; plans &
  payments flow; "6,000+ students enrolled" social proof.
- **Weaknesses / friction:** dated WP visual system; legacy duplicate pages everywhere
  (`/login`, `/login-2`, `/login-3`, `/ssce`, `/ssce2`, `/utme`, `/utme2`…) — IA debt;
  subscription wall around all content; no exam-accurate simulation (counts, timers,
  marking); no spaced repetition; no personal analytics or weak-topic diagnosis; no
  countdown/motivation system; no AI help.

**JAMB CBT desktop software (ExamKey & resellers)** — the exam-day simulation gold
standard, distributed as installable software sold through agents. Strength: exact
180-question / timed / marked interface. Weakness: everything else — install friction,
Windows-only, no cloud progress, no analytics, no explanation of answers.

### 2b. Arena B — the global benchmarks

**Khan Academy (2026)** — mastery-learning units, progress rings, official test prep
(SAT/AP/LSAT/MCAT/Praxis), **Khanmigo** AI tutor at $4/mo, teacher classes with
assignments + dashboards, badges/energy points, ~20,000 subtitle translations, offline
video distribution partnerships. Documented weakness: Khanmigo made basic calculation
errors in a 2024 WSJ test — AI tutor without guardrails is a trust liability. Progress =
video watched / exercise done, not a predicted exam score. US-centric; nothing for JAMB.

**Quizlet** — flashcard sets, Learn/Test modes, Q-Chat AI, study guides; advanced modes
paywalled. Weakness: UGC question quality is uneven; shallow for high-stakes simulation.

**Anki** — the SM-2 spaced-repetition engine, total user control. Weakness: brutal UX,
no content, no exam framing; retention without content is a tool, not a platform.

**Duolingo** — learning path, streaks, leaderboards; 2026 moved from hearts to an energy
system (public backlash). Weakness: gamification pressure over mastery; far too shallow
for JAMB-grade exam prep.

**Brilliant** — interactive, hands-on problem solving with visual explanations.
Weakness: subscription-only, narrow subject coverage, no past-paper bank.

**Photomath** — photo → step-by-step solution. Weakness: answer-copying, no retention.

**Notion / Obsidian / RemNote** — workspace personalization, notes, SR plugins.
Weakness: no learning science by default; steep setup; student needs the plan handed to
them, not assembled by them.

## 3. Cross-cutting structural weaknesses — the eliminate list

1. **Pay-per-exam activation codes** (myschool) → one subscription, every board.
2. **News/social-first IA** (myschool home) → study-first: Today, Study, Practice,
   Progress, Library.
3. **Desktop-software distribution** → secure, install-free web PWA.
4. **Completion-based progress** → per-concept mastery + weak-topic diagnosis + a
   predicted board score.
5. **No exam-accurate in-browser simulation** → board-true counts/duration/marking in
   the browser, not in downloaded software.
6. **Unverified UGC questions** (Quizlet) → verifier-first bank; everything
   `needs-human-review` until a human says otherwise.
7. **Unguarded AI tutors** (Khanmigo errors) → rate-limited, cost-guarded tutor that
   explains the *why* and never marks itself verified.
8. **Gamification dark patterns** (hearts/energy) → honest streaks + league, opt-out.
9. **No low-bandwidth/offline-first design** → PWA, canvas/CSS motion only, tiny pages.
10. **Dated visual systems** (WP themes, hero carousels) → token-driven themes, gated
    motion, measured contrast.

## 4. Proven patterns to adopt — elevated past the original

| Pattern (source) | How Gnostiri surpasses it |
|---|---|
| Mastery learning & unit progress (Khan) | SM-2 mastery per concept + per-topic exam breakdown + predicted board score — diagnosis, not just completion |
| Exam-accurate CBT (JAMB desktop software) | Board-true 180 Q / 120 min / /400 **in the browser PWA** — no install, cloud progress |
| AI tutor (Khanmigo, Q-Chat, Photomath) | Atria-Dawn with rate limits + cost guards, wired **into CBT review** ("explain this wrong answer"), never self-verifying |
| Spaced repetition (Anki) | Built-in SM-2 due-queue surfaced on Today — not a plugin the student must install |
| Gamification (Duolingo, myschool leaderboard) | League + streak, honest, no dark patterns, opt-out in settings |
| Worked solutions (Brilliant/Photomath) | Every question carries a worked-explanation path |
| Personal workspace (Notion) | Library + per-question bookmarks/notes |
| Official prep partnership (Khan × College Board) | Board partnerships (JAMB/WAEC) — owner-side |
| Accessibility & theming (nobody in arena A) | 6 themes, measured contrast, 44px targets, reduced-motion — already ahead; keep raising the bar |

## 5. Gnostiri today (verified against the repo)

- **IA:** bottom tabs Today `/`, Study `/study`, Practice `/cbt` (HS) | `/practice`
  (UNI), Progress `/progress`, Library `/library`; drawer zones *My learning*
  (study-plan, progress, league, certificates-UNI) and *Account* (pricing, billing,
  profile, settings); `/tutor`, `/discovery`; two cookie-scoped lanes
  (highschool / university) that never collapse (`nav-model.ts`).
- **Content:** 2,800 JAMB questions / 16 subjects, board-true simulation, SM-2 mastery,
  Atria-Dawn tutor, Prime paywall, Payment/Invoice billing, avatar upload, 6 themes.
- **Home (signed in):** Greeting + lane "what now" panel (`TodaysPath` /
  `UniversityToday`) + `WeekTimeline` + `HighSchoolMomentum`.
- **Settings:** learning-domain, appearance (theme/motion), tour, keyboard shortcuts,
  premium status.

**Gaps vs §4 (grep-verified):** the progress page has no "drill your weak topics"
action; CBT results do not deep-link wrong answers into the tutor; settings has no
density / text-scale / notification preferences; Today has no SM-2 "due now" queue
card; no per-question bookmark/note surface in the Library flow.

> **Correction (2026-12-05, after shipping #222/#224):** the claim above that "the
> exam countdown lives only on `/study-plan`, not on Today" was wrong — Today
> already renders the countdown to the plan's exam date through
> `TodaysPath` (`src/components/dashboard/TodaysPath.tsx` → `ui/Countdown`). The
> gap was never the countdown; it was that a new learner had no path to set an
> exam date at all, which the #228 first-run checklist now closes. The other four
> gaps were closed by #222 (drill), #223 (tutor deep-link) and #224 (settings).

## 6. Build backlog — mapped to the owner's seven vectors

**P0 — next two weeks (highest leverage, all on existing engines):**
1. **Features + Structuring:** "Due now" SM-2 review queue card on Today + a
   "Practice your 12 weak topics" drill launched from `/progress` → `/cbt?topics=…`.
   Closes the Anki-gap (retention surfaced, not buried).
2. **Features:** CBT results → per-wrong-question "Explain this with Atria" deep-link
   (tutor receives the question + options as context). Closes the Khanmigo/Photomath
   loop *inside* the exam flow.
3. **Settings:** preference depth — text scale, density, notification prefs, explicit
   reduced-motion toggle, exam-date countdown preference.

**P1 — following month:**
4. **Gating:** progressive disclosure — free tier gets a daily drill allowance with a
   clear, non-dark-pattern upgrade path on `/pricing`; Prime = full sims + unlimited
   tutor. Paywall UX must state exactly what is locked and why.
5. **UI/UX + Structuring:** first-run onboarding checklist (pick board → pick 4
   subjects → set exam date → plan auto-builds) with empty states that teach.
6. **Features:** per-question bookmark + note, surfaced in Library.
7. **UI/UX:** exam countdown on Today (move/promote the existing Countdown primitive).

**P2 — quarter:**
8. **Structuring:** ⌘K command palette over routes + subjects + topics.
9. **Features:** WAEC / Ghana board (owner go-ahead pending) — same engine, new bank.
10. **Design system:** full component inventory + state matrix (default/hover/focus/
    disabled/loading/empty/error) audit against the token ladder.
11. **Features:** class/teacher dashboard (Khan-style) — post-launch, needs a Class
    model.

## 7. Proposed first builds (awaiting owner approval before any code)

- **A. Due-now queue + weak-topic drill (P0-1)** — SM-2 data already exists; this is
  surfacing + one drill route. Approach: new card component on Today + `topics` filter
  param on the existing CBT start flow.
- **B. Tutor deep-link from CBT review (P0-2)** — approach: `/tutor?question=<id>`
  carrying sanitized question context server-side, one API-free navigation.
- **C. Settings depth (P0-3)** — approach: extend the existing settings sections with
  new persisted prefs (profile row fields), each with a pin test.

Each ships as its own `agent-app/*` branch → PR → CI green → merge → live-verified,
per the repo's standing rules.

---

## 8. Owner directives recorded 2026-12-05

- **GSE is not JAMB-only, and boards serve theory + practical items.** The schema
  already anticipates this — `Question.type` (default `mcq`), `markingGuide`,
  `markingPoints`, `marks`, and a `theoryCapable` flag on every board preset
  (`src/lib/cbt/config.ts`). Shipped with #223: grading carries type/markingGuide/
  explanation into the review report; the review screen renders the examiner's
  marking guide for non-MCQ items; the objective sampler still draws MCQs only;
  the tutor deep-link sends the marking guide to the model for point-by-point
  assessment. Next boards (WAEC, Ghana) set `theoryCapable: true` and their own
  section config in the preset — no engine change.
- **Atria-Dawn (the AI tutor) is not connected in production right now, and any AI
  provider may be configured later.** The tutor API already answers **503
  `notConfigured`** (never a 500) when `OPENAI_API_KEY` is unset; the tutor page
  shows an honest "not connected yet" panel naming the env knobs
  (`OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_TUTOR_MODEL`) and still renders
  the authored explanation/marking guide. Provider swap is config-only.

---

## 9. P1 tranche — first-run path shipped (#228)
**The gap:** a new learner lands on Today with nothing chosen, nothing scheduled
and nothing built, and the app never says so. Competitors front-load a short,
honest "do this next" path; ours had the feature tour and nothing after it.

**Shipped in #228 (schema-free, both lanes):**
- **First-run checklist on Today** — three steps derived from real state (board
  chosen → exam date set and plan built → first practice; the university lane
  starts at the programme instead of the board), one 44px door per unfinished
  step — no destination gets two doors on one screen — and nothing at all once
  the learner is set up. Logic lives in
  `src/lib/onboarding/checklist.ts` (pure, unit-tested), the card in
  `src/components/dashboard/FirstRunChecklist.tsx`.
- **Board persistence** — `POST /api/cbt/session` now remembers the board on
  `Profile.preferredExam`, so the drill, the checklist and the plan agree with
  the board the learner actually sits. Nothing wrote that column before.
- **Drill board fix** — `/cbt/drill` builds its paper for the board the weak
  topics belong to (their topic ids carry it), not a hard-coded "jamb"; a WAEC
  learner was getting a JAMB paper with their topics filtered out.
  `src/lib/cbt/drill-board.ts`.

**Still open in P1:** the gating pass (free-tier drill allowance + a paywall
that states exactly what is locked and why — needs a product call on the
allowance size, and live checkout verification waits on the owner's payment
credentials); per-question bookmark + note (needs a migration, and the app DB
is unreachable from the build box — owner-side); SM-2 "due now" queue card.

---
