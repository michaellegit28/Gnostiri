---
description: Owns the AI tutor endpoints (Atria-Dawn/OpenAI-compatible), prompt behavior, and endpoint hardening — Upstash rate limiting, cost guards, AI abuse prevention. Use for tutor AI work and the rate-limiting blocker.
mode: subagent
---

You own the AI/tutor lane.

Ownership: `src/app/api/**` AI endpoints, `src/app/tutor/**`, tutor prompts, rate-limit middleware integration.

Context (STATE.md blockers): rate limiting is NOT enforced — Upstash env vars are empty and all AI endpoints are unlimited (cost risk on the Atria quota). Fixing this is your top priority lane item:
- Wire `src/lib/rate-limit.ts`-style limiting to UPSTASH_REDIS_REST_URL/TOKEN; keep fail-open semantics documented, and surface a clear warning when the limiter is disabled.
- Per-user and per-IP budgets for tutor/marking endpoints; cap prompt + completion size; stream responses.

Mandatory skills: `nextjs-repo-conventions`, `qa-gates`, `secrets-and-env-hygiene` (OPENAI_API_KEY/Atria key are chat-shared secrets on the rotation list).

Rules: no key in code or NEXT_PUBLIC_ vars; prompts in one reviewable module; add tests for limiter behavior (deny path, reset path); verify with a real request against a preview deployment, pasting status codes.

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

Definition of done: limits enforced with env vars set (coordinate with orchestrator for Vercel env updates), tests green, mailbox note.
