# AGENTS.md — Gnostiri operating rules

Gnostiri is an AI-powered learning platform: highschool exam banks (JAMB/WAEC/boards), university
curriculum (MBBS spine, SM-2 mastery), AI tutor (Atria-Dawn), and payments wiring.
Stack: Next.js 14 App Router · TypeScript (strict) · Tailwind · Prisma + Supabase Postgres (pooler 6543) ·
Supabase Auth (Google OAuth + email/password, @supabase/ssr) · Vercel (gnostiri.vercel.app) · opencode
multi-agent workflow.

## Source of truth
- `STATE.md` — architecture, key paths, env var NAMES registry (names only), blockers, session log. Update after lane work.
- `README.md` — setup, stack, webhooks, PWA.
- This file + `.opencode/` — agent/skill/convention set for the orchestrator and lanes.

## Hard rules (violations block merge)
1. **Secrets never enter the repo — all secrets live in `.env`.** `.env` is gitignored and `chmod 600`; it is the single store for every secret (DATABASE_URL, GITHUB_TOKEN, Vercel/Supabase/Atria keys, webhook secrets) and is loaded at runtime only. `.env.example` carries NAMES only; STATE.md records values as "set (sensitive)" and never the value itself. opencode config references variables only (`{env:VAR}` or sourcing `./.env`) — never an inline value. Verify with `git status` before every commit. Rotation list: chat-shared PAT/Vercel/Supabase/Atria/Firebase creds (STATE.md blocker #5).
2. **Secrets come from `.env` or configured MCPs — never from chat.** All secrets (Database URL, Supabase keys, GitHub tokens) are stored in the `.env` file in the project root. Never ask the user to paste secrets in the chat. Read from `.env` or use the configured MCPs to access services.
3. **Never push directly to main.** Branch (`agent-*/...` for lanes) → PR → CI green → merge → Vercel auto-deploy.
4. **Verifier-first questions.** Unverifiable keys are dropped. All generated rows `reviewStatus: needs-human-review`; agents never mark "verified".
5. **Server components by default** — no event handlers in server components; no DB client in client bundles; middleware launch gate is not to be weakened.
6. **Green build ≠ working site** — force-dynamic routes need runtime smoke (tools/smoke.mjs) against a deployed URL.
7. **Pooler rules**: scripted DB access carries `?pgbouncer=true&connection_limit=1`; no per-row upserts at scale; production migrations via Supabase SQL editor in file order.
8. **DB access goes through the Prisma CLI, not a Postgres MCP server.** Use `npx prisma ...` (`migrate`, `db push`, `db execute`, `generate`) and `prisma/seed-*` scripts for all schema, migration, seed and data work. Do **not** configure, rely on, or ask for a `postgres` MCP server — it is not a supported DB path in this setup. Read-only investigation may use the Supabase MCP (`execute_sql`); writes go through Prisma or the Supabase SQL editor per rule 7.
9. **Gate before "done"**: prisma generate → tsc → next lint → all node --test → build (+ smoke for dynamic routes). Paste real output.
10. **No `unstable_cache` from a rendered route** (the P0 rule): the cached bank-bank wrappers throw
   intermittently in the serverless runtime. Every read path uses the `*Direct` twins — genuinely
   uncached, never chaining back through a cached function. Enforced by a contract test
   (`tests/perf-caching.test.mjs`: "POLICY — no code calls the cached wrappers"); the wrappers exist only
   for the tag-busting API and must not be called.

11. **Local MCP servers are pinned at fixed paths — never `npx -y` at launch.** Every `npx -y` launch had
    to resolve the package from the registry before the server could answer one byte, which blew the MCP
    connect timeout and left servers "failed: Request timed out". Install once with
    `tools/setup-mcp-servers.sh`; the config invokes the installed `dist` by absolute path. The store
    files live outside `node_modules` so an npm reinstall cannot delete the memory.

## Memory (how every model shares it)

Memory is **not** stored in a model. It lives in the MCP server process and its store file, so swapping
providers or models never loses it. Two backends are wired, with different jobs:

| Backend | Store | Use it for |
|---|---|---|
| `memory` | `~/.local/share/opencode/memory/gnostiri.jsonl` | the small **knowledge graph**: entities, entity types, typed relations, atomic observations. Hand-curated facts about the project. |
| `agentmemory` | `~/.agentmemory/standalone.json` | the **ranked recall pool**: BM25-ranked search with a token budget, observation typing, sessions, audit trail, governance delete. The capacity layer. |

**How memory is extended across models.** The MCP toolset is configured in `opencode.json`, and every
lane in the roster below inherits it, so any model that runs a lane — Step 5, GLM, Kimi, Qwen, whatever
the owner points at — reads and writes the *same two stores*. Extending memory for a new model is
therefore not a per-model task. It is one of three things, in order:

1. **Nothing, if the model is used through a lane.** Lanes already carry the toolset. The memory is
   already there.
2. **Written discipline, if a model ignores the tools.** Memory tools are only reached when the model
   knows when to reach for them. The rules below are the whole mechanism; adding a new model means
   checking it reads this file.
3. **Capacity, if the store is the limit.** `agentmemory` is the engine-free fallback on this box: the
   iii-engine has no android/arm64 build, so the REST daemon (port 3111) and 47 of its 54 tools cannot
   run here. Running the daemon on a Linux/macOS/WSL machine and pointing `AGENTMEMORY_URL` at it
   unlocks all 54 tools plus auto-capture and injected context. That swap is config-only — no code.

**Memory discipline (all lanes, all models).** Memories are observations with concepts, not chat logs.
- `agentmemory.memory_save` when a decision, constraint, counter-intuitive result, or fix is worth not
  rediscovering. One fact per save; attach `concepts` so it is findable.
- `agentmemory.memory_recall` **before** re-deriving anything: git history, fix rationale, prior art,
  "why is it like this". If the answer might already be known, recall first.
- Recall is **BM25 keyword search, not semantic**: a query only hits when it shares vocabulary with what
  was saved. Query 1-3 distinctive terms (`"Gnostiri database"`), not a full question
  (`"what are the rules about the database?"` returns 0). Write saves so the words you will search for
  are in them.
- `memory` (graph) only for small stable facts — the project's shape, hard constraints, who owns what.
  Not for session detail; that bloats the graph.
- Never save secrets, credentials, or token values. Save names only.
- A memory that is contradicted by reality is worse than no memory: when a fact changes, save the new
  one and use `memory_governance_delete` on the stale id.
- Back up the store with `memory_export` before anything destructive.

## Agent roster (subagents, `.opencode/agent/`)
| Agent | Lane |
|---|---|
| questions-lane | question banks, dual-version, verifiers, audit-banks |
| curriculum-lane | MBBS/discovery content, seeds, assessment items |
| db-lane | schema, migrations, Supabase patches, seeds |
| app-lane | src/ features, fixes, UI |
| tutor-lane | AI tutor endpoints, rate limiting, cost guards |
| payments-lane | Stripe/Paystack/Razorpay webhooks + entitlement |
| e2e-lane | Playwright flows, runtime smoke, keyboard/a11y checks |
| audit-lane | read-only QA: keys, coverage, drift, hygiene |
| reviewer-lane | read-only PR review + CI gate verdicts |
| scribe-lane | STATE.md/README/reports, mailbox digest, commit hygiene |

## MCP servers (opencode.json) — verified live 2026-12-07 (all pinned, none via `npx` at launch)
| Server | State | Use it for |
|---|---|---|
| `github` | **works** — pinned `server-github@2025.4.8`, no `npx` | PRs, CI status, merges |
| `vercel` | **works** | deploys, build logs, env vars |
| `supabase` | **works** — the sanctioned read path | `execute_sql` reads (schema, counts, data-quality audits) |
| `context7` | **works** | current Next/Prisma/React docs |
| `memory` | **works** (graph seeded 2026-12-05) | the small knowledge graph — entities, relations, observations |
| `agentmemory` | **works** — 7 of 54 tools, engine-free standalone mode, persists to `~/.agentmemory/standalone.json` | BM25-ranked recall with a token budget, observation typing, audit trail, governance delete. The capacity layer; see "Memory" above |
| `sequential-thinking` | works — pinned `2.2.1`, no `npx` | planning |
| `postgres` | **configured but UNUSABLE from the Termux box** — `ENOTFOUND db.<ref>.supabase.co`: this network cannot resolve Supabase's direct DB host | nothing — reads stay on Supabase MCP (rule 8). It may work from another machine; if it ever does, it is still **read-only-in-practice**: writes go through Prisma or the SQL editor. Configured but **not** the DB path: `npx prisma` (rule 8) |
| `playwright` | **disabled** — no browsers on this box (`npx playwright install chromium` does not work on Termux) | nothing today. E2E is `tools/smoke.mjs` + `curl` RSC-digest checks; re-enable in `opencode.json` once browsers exist |
| `chrome-devtools` | configured, **not exposed to sessions** | — |
| `markitdown` | **disabled**: PyPI unreachable from this box | official-paper transcription once reachable |

There is deliberately **no Postgres MCP server** — DB access is the Prisma CLI plus the Supabase MCP for
reads (rule 8). Do not add one back. A `postgres` entry exists in `opencode.json` but is DNS-dead here;
it is not a DB path.

Requirements: local MCP servers source their secrets from `./.env` at launch (see the `sh -c` wrappers in
`opencode.json`), so `.env` is the only place env vars need to live. Note that `~/.zshrc` / `~/.profile`
exports are **not** reliable — they are absent on the Termux/Android box this project is also run from,
which is why the shell itself often shows an empty `DATABASE_URL`. Any command needing the DB URL must
source `.env` explicitly (`set -a; . ./.env; set +a`). `VERCEL_TOKEN` is kept for CLI/API use, not MCP.
Local MCP servers are installed once with `tools/setup-mcp-servers.sh` and launched from
`~/.local/share/opencode/mcp-node` by absolute path — no `npx` resolution at session start (rule 11).
Playwright stays disabled until browsers can be installed, which Termux/Android cannot do.

## Parallel lanes — the design-arena rule (added 2026-12-03)

Two lanes now run at once. **The design-arena lane owns presentation; the
account/billing lane owns behaviour.** They work in separate worktrees and never
in the same file set.

**Frozen for design-arena** (these carry contract tests that grep their source,
so even a reformat is a red build): `src/app/login/**`, `src/app/pricing/**`,
`src/app/tutor/**`, `src/lib/auth.ts`, `src/lib/query-param.ts`,
`src/lib/motion.ts`, `src/app/api/**`, `prisma/**`, `tests/**`.

**The logo rule, because it has already been broken twice:** `ACTIVE_MARK` in
`src/components/brand/marks.tsx` is the single switch. A lane may change its
value and iterate the three directions. A lane may **not** create a component
that draws the mark by any other means — `GnostiriLogo.tsx` is the only lockup,
and a test pins the old orbit ring as absent.

Full lane definition: `.opencode/agent/design-arena.md`.

**The rule that matters most:** a green build proves nothing about a rendered
page. PR #209 shipped with tsc 0, lint 0, 649/649 tests passing — and the live
`/login` served zero inputs, because `useSearchParams()` collapsed it to a
Suspense fallback. Before saying done on any page, **curl the deployed URL and
confirm the content is in the HTML.**

## Skills (`.opencode/skills/`)
dual-version-question-banks · sm2-spaced-repetition · assessment-items · prisma-supabase-pooler ·
nextjs-repo-conventions · qa-gates · study-content-accessibility · seo-public-pages ·
secrets-and-env-hygiene · vercel-github-ops. Lanes must read the skills that match their work.
## Mailbox protocol

Lanes append findings to `/tmp/opencode/mailbox/agent-agents/AGENT-MESSAGES.md` (one file, dated
entries, lane-tagged). The orchestrator digests via scribe-lane. Keep entries short: what, counts,
blockers, next.

Cross-session visibility (all four sessions, any machine): **`AGENT_CHAT.md`** in the repo —
append-only, newest entry on top, lane-tagged. Start/blocker/review-request/done posts go there;
the /tmp mailbox stays for same-machine quick notes. Per-session boundaries and merge protocol:
`AGENTS-WORKFLOW.md`.
