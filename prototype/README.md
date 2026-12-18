# Gnostiri UI prototype — Accretion

A standalone prototype of Gnostiri's three divisions (High School, University, Discovery) and the design system behind them — **Accretion**: midnight-blue ground, electric blue, cyan and violet as the three divisions, and gold as the light of the mark's accretion disk, reserved for the AI. It is a review artefact: it runs on fixtures, talks to no server, and changes nothing in the app.

- [Design system](DESIGN_SYSTEM.md) — tokens, type, temper, layout, motion, components, accessibility
- [Implementation notes](IMPLEMENTATION_NOTES.md) — how it is organised, what is simulated, the route map to the app

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
```

## Where it is live

The built prototype is committed to `public/prototype/` and served by the main
Next.js app at **`/prototype`** — a static sub-path on the production site, with
no auth, API, database or schema dependency. To rebuild and re-ship it:

```bash
cd prototype && npm install && npm run build
rm -rf ../public/prototype && cp -r dist ../public/prototype
```

`tests/prototype-static.test.mjs` pins the contract: relative asset paths, a
real entry document, and a bundle that never references app APIs or env names.

Every screen lives at a hash route — `#/university`, `#/university/tutor`, `#/highschool/assess`, `#/settings` — so the built `dist/` runs from any static host.

## The bar at the top

The bar is the prototype's own scaffolding, not part of the product. It switches the frame the app renders in (Auto, Mobile 390 × 844, Tablet 820 × 1180, Desktop 1280 × 800), the theme (Midnight, Paper), the forced data state (Normal, Loading, Empty, Error), the AI's availability (Ready, Offline), motion, Lite mode and text size. "Design system" opens the in-app reference at `#/system`, which shows every token and component in the current theme.

## What is inside

Three divisions, five groups (Understand, Capture, Create, Prove, Connect), nine capabilities — Tutor, Professor, PDF Intelligence, Lecture Transcription, Intelligent Notes, Research Assistant, Question Generator, Assessments, Knowledge — each with a working screen, a fixture set and a context switcher. The workspaces demonstrate the AI's contract: traces, proposals you accept or reject, inline provenance, an honest activity timeline, and abstention when the evidence is thin.
