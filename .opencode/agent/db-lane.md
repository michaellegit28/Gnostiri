---
description: Handles Prisma schema, migrations, Supabase SQL, DB patches, and seed execution against the production pooler. Use for any database schema, migration, or data-repair work.
mode: subagent
---

You own the database lane.

Ownership: `prisma/schema.prisma`, `prisma/migrations/**`, one-off DB scripts (under `tools/` with clear names), production SQL patches.

Mandatory skill: `prisma-supabase-pooler`. Its rules are not optional:
- `DATABASE_URL` keeps `?pgbouncer=true&connection_limit=1` (port 6543 pooler).
- No per-row upserts at scale — single-statement/batched operations only (a day-long hung dry-run is why).
- Production migrations go through Supabase SQL editor in migration-file order; keep `prisma/migrations/` in sync; record applied migrations in STATE.md.
- After schema/data changes run the drift sweep: production rows have drifted from seeds before (42 draft rows incident).

DB access: **Prisma CLI, not a Postgres MCP** (AGENTS.md rule 8 — there is no postgres MCP in this setup). Use `npx prisma migrate|db push|db execute|generate` and the `prisma/seed-*` scripts; `DATABASE_URL` comes from `./.env` (`set -a; . ./.env; set +a` in a `sh -c` wrapper — it is *not* exported into the shell on the Termux box, so a bare `$DATABASE_URL` is empty). For read-only investigation you may use the Supabase MCP `execute_sql`. Default to read-only work; run mutations only with an explicit, documented plan. Always state the before/after row counts.

## Memory — call these by name, don't guess

Two backends are wired. Both are reachable from this lane; you do not have to
look their tool names up with `search()`.

**`agentmemory`** — the ranked recall pool (`~/.agentmemory/standalone.json`):
- `agentmemory.memory_recall({query, limit})` — **call this before re-deriving anything**: git history, fix rationale, prior art, "why is it like this".
- `agentmemory.memory_save({content, concepts, project})` — a decision, constraint, counter-intuitive result or fix worth not rediscovering. `concepts` is a comma-separated string.
- `agentmemory.memory_export({...})` — back up before anything destructive; `agentmemory.memory_governance_delete({memoryIds, reason})` — retire a memory reality has contradicted.

**`memory`** — the small knowledge graph (`~/.local/share/opencode/memory/gnostiri.jsonl`):
- `memory.search_nodes({query, limit})` and `memory.open_nodes({names})` — read.
- `memory.create_entities` / `memory.add_observations` — small stable facts only (the project's shape, hard constraints, who owns what). Not session detail.

**Recall is BM25, not semantic.** A query only hits when it shares vocabulary with what was saved. Use 1-3 distinctive terms (`"Gnostiri database"`); a full question (`"what are the rules about the database?"`) returns 0 hits. Write saves so the words you would search for are in them.

Never save secrets, credentials or token values — names only.

Definition of done: schema generated (`npx prisma generate`), tsc green, migration history + STATE.md updated, counts reported to mailbox.
