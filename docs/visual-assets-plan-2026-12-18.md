# Visual Assets — proposed implementation plan (2026-12-18)

Status: **DRAFT — awaiting owner approval. No implementation started and no schema
has been changed.**

## 1. Audit of what exists today

- **Question diagrams:** `Question.imageUrl String?` is a plain URL carried through
  practice, CBT, print manifests and the quiz components via `QuestionFigure`.
  There is no alt-text field, caption, licence, attribution, tag, upload history
  or admin management surface for it.
- **Static diagrams:** `public/diagrams/*.svg` holds 48 hand-authored SVG diagrams
  (biology, chemistry, physics, agriculture, geography, fine art). They are
  committed files served by the repo, not database-backed assets.
- **Storage:** Supabase Storage is already used for profile pictures via the
  `avatars` bucket with own-folder policies (`prisma/owner-sql/20261203_avatar_storage.sql`).
  There is no asset bucket for course/module/lesson imagery.
- **Lessons/courses/modules:** no image fields or media resolver exist. The
  university course/module/lesson seeds write text/content only.
- **Admin surfaces:** `/admin` indexes review, reports, history, question sets and
  alignments. There is no asset library, upload flow, metadata editor or
  assignment UI.
- **Content governance:** `ContentRevision` is append-only and already models
  immutable version history for content. Visual asset versions should follow the
  same pattern, not overwrite history.

## 2. Scope of the system

An admin-only visual asset library covering images, diagrams and charts:

- upload from the admin UI (PNG/JPEG/WebP and sanitised SVG);
- preview before publishing and in listings;
- metadata: title, kind, caption, alt text, licensing/attribution, source,
  tags and optional credit link;
- append-only version history (replace an image creates a new version; old
  versions remain readable and reversible by creating a new version that points
  at an earlier one);
- assign assets to courses, course modules, lessons, assessment items and
  question figures with an optional per-assignment caption/alt override;
- learner-facing surfaces read only **published** assets; drafts and rejected
  files are never exposed to learners;
- admin approval is explicit: AI may later validate/flag metadata, but never
  publishes or replaces an approved asset (same boundary as content review).

Out of scope for this phase: learner uploads, AI image generation, automatic
image cropping/CDN transforms beyond what Supabase Storage provides, and
redesigning existing pages. Wiring resolved assets into the existing course,
module and lesson page layouts will be a separate reviewed UI change.

## 3. Proposed additive schema

All changes are additive/non-destructive. Existing `Question.imageUrl` and
`public/diagrams` keep working throughout.

### `VisualAsset`

| column | type | notes |
|---|---|---|
| `id` | `TEXT` PK | cuid |
| `kind` | `TEXT` | `image` / `diagram` / `chart`; check constraint |
| `status` | `TEXT` | `draft` / `published` / `archived`; default `draft` |
| `title` | `TEXT` | admin-facing name |
| `caption` | `TEXT` | optional learner-facing caption |
| `altText` | `TEXT` | required before publish (or explicit `decorative` flag) |
| `decorative` | `BOOLEAN` | default `false`; if true alt text is empty by design |
| `license` | `TEXT` | e.g. `original`, `CC-BY-4.0`, `public-domain`, `all-rights-reserved` |
| `attribution` | `TEXT` | required when licence is not `original`/`public-domain` |
| `sourceUrl` | `TEXT` | optional provenance link |
| `tags` | `TEXT[]` | default `{}`; GIN index for filtering |
| `createdById`, `approvedById` | `TEXT` FK User (SET NULL) | audit actors |
| `createdAt`, `updatedAt`, `approvedAt` | timestamps | |

Indexes: `(status)`, `(kind)`, GIN on `tags`.

### `VisualAssetVersion` (append-only)

| column | type | notes |
|---|---|---|
| `id` | `TEXT` PK | |
| `assetId` | `TEXT` FK VisualAsset ON DELETE CASCADE | |
| `version` | `INTEGER` | `> 0`; unique `(assetId, version)` |
| `storageKey` | `TEXT` | object key in the staging/public bucket |
| `publicUrl` | `TEXT` | nullable until published |
| `mimeType`, `sizeBytes` | `TEXT`, `INTEGER` | validated server-side |
| `width`, `height` | `INTEGER` | optional intrinsic dimensions |
| `checksum` | `TEXT` | sha256 hex for duplicate detection |
| `altText`, `caption`, `license`, `attribution` | snapshots at that version | immutable history |
| `restoredFromVersion` | `INTEGER` | nullable; set when a restore creates a new version |
| `uploadedById` | `TEXT` FK User (SET NULL) | |
| `createdAt` | timestamp | |

Rules: `ContentRevision`-style immutability — no update/delete API for existing
versions; publishing/replacing writes a new version row and points the asset at
it. A restore creates a new version carrying forward an earlier version's
metadata/file reference.

### `VisualAssetAssignment`

| column | type | notes |
|---|---|---|
| `id` | `TEXT` PK | |
| `assetId` | `TEXT` FK VisualAsset ON DELETE CASCADE | |
| `targetType` | `TEXT` | `course` / `courseModule` / `lesson` / `assessmentItem` / `question` |
| `targetId` | `TEXT` | target row id (not FK because targets span tables) |
| `role` | `TEXT` | `cover` / `diagram` / `chart`; default `diagram` |
| `orderIndex` | `INTEGER` | default `0` |
| `captionOverride`, `altOverride` | `TEXT` | nullable |
| `pinnedVersionId` | `TEXT` FK VisualAssetVersion (SET NULL) | optional; null = latest published |
| `assignedById` | `TEXT` FK User (SET NULL) | |
| `createdAt`, `updatedAt` | timestamps | |

Unique `(targetType, targetId, role, orderIndex)`; indexes on `(assetId)` and
`(targetType, targetId)`. If the tables are missing, admin pages report
"not provisioned" instead of 500ing, matching the Phase 1 pattern.

## 4. Storage design

- **Bucket `visual-assets-staging` (private):** uploaded drafts and rejected
  files. Never rendered to learners.
- **Bucket `visual-assets` (public read):** only approved/published files
  copied here on publish. Public URLs are stable; object keys include asset id,
  version and random suffix.
- **Server-only writes:** upload, publish, replace and restore run in admin API
  routes gated by `requireAdmin()`. The browser never receives a service key.
- **Owner prerequisite:** `SUPABASE_SERVICE_ROLE_KEY` must be added to Vercel
  (and local `.env`) so the server can write to Storage without opening direct
  browser write policies. This is a name-only requirement; no value belongs in
  the repo. Until configured, the admin asset surface fails honestly with a
  "storage not provisioned" panel.
- **Validation:** max upload size (proposal 10 MB for images, 2 MB for SVG),
  MIME allowlist `image/png`, `image/jpeg`, `image/webp`, `image/svg+xml`;
  SVG sanitisation strips `<script>`, event-handler attributes, `foreignObject`
  and external `href` references; checksum dedupe warning.
- **Lettered migration file** to be supplied as paste-ready SQL for the owner
  SQL editor, additive only (`CREATE TABLE IF NOT EXISTS`, indexes), never
  destructive.

## 5. Admin UX

- `/admin/assets` — server-gated library grid/list with previews, kind/status/
  tag filters and search; links from `/admin` and `/admin/review`.
- `/admin/assets/new` — upload form: file picker, preview, title, kind,
  caption, alt text (or explicit decorative checkbox), licence/attribution,
  source URL, tags.
- `/admin/assets/[id]` — detail page:
  - large preview, metadata edit, publish/archive actions (admin only);
  - version timeline (append-only, shows uploader/date/checksum/restoredFrom);
  - "Upload new version" and "Restore this version" (creates a new version);
  - assignments panel: attach to course/module/lesson/assessment item/question
    with role, order, optional alt/caption override; remove assignment.
- All controls keep the 44px tap-target floor, labelled form fields, keyboard
  operations and `role="alert"`/`role="status"` feedback.

## 6. APIs (all admin routes call `requireAdmin()` first)

- `POST /api/admin/assets` — multipart upload or create-from-existing-key;
  validates file, sanitises SVG, uploads to staging bucket, creates
  `VisualAsset` + version 1.
- `GET/PATCH /api/admin/assets/[id]` — read/edit metadata; status transitions
  through explicit `POST .../publish`, `POST .../archive`.
- `POST /api/admin/assets/[id]/versions` — upload replacement version.
- `POST /api/admin/assets/[id]/revert` — restore a prior version by creating a
  new version (mirrors content reversal semantics).
- `POST/DELETE /api/admin/assets/[id]/assignments` — create/update/remove
  assignments.
- `GET /api/admin/assets/[id]/preview-url` — short-lived signed URL for staging
  preview (admin only).
- Public read helper: `src/lib/visual-assets.ts` pure resolver returns published
  asset metadata + public URL for a target, respecting optional version pinning.
  No public API is added until a learner surface consumes it.

## 7. Implementation sequence (each step its own small PR + gates)

1. **Schema + pure library:** additive Prisma models/migration, checksum/tag/
   licence validation helpers and tests. No UI/runtime dependency yet.
2. **Owner SQL + storage buckets/policies** (paste-ready in `docs/owner-actions`);
   run by owner before upload route is enabled.
3. **Upload + staging + metadata APIs + admin auth tests.**
4. **Admin library/upload/detail/version/assignment UI** with runtime smoke and
   accessibility checks.
5. **Publish + public resolver + integration into course/module/lesson/question
   rendering** (separate visual review; legacy `imageUrl` fallback preserved).
6. **Optional import** of the 48 `public/diagrams/*.svg` as original assets with
   metadata, only after owner approval.

Every PR: TDD tests first, `tsc --noEmit`, full `node --test`, `next lint`,
CI green, merge, Vercel READY, production runtime curl/smoke.

## 8. Owner decisions needed before implementation

1. **Approve this plan** and the additive schema.
2. **Storage credential:** approve adding `SUPABASE_SERVICE_ROLE_KEY` to Vercel
   and local `.env` (server-only) for staging/public bucket writes.
3. **Licence policy:** confirm required fields on publish; proposal is
   attribution required for non-original/non-public-domain licences.
4. **SVG policy:** confirm sanitised SVG uploads are acceptable, or prefer
   raster-only (PNG/JPEG/WebP) with SVG diagrams converted on upload.
5. **Version pinning default:** confirm assignments follow latest published
   version by default, with optional pin-to-version for specific question/
   lesson figures.
6. **Existing diagrams:** whether to import the 48 `public/diagrams/*.svg` as
   baseline assets after Phase 5 or leave them as static files for now.

Nothing in this plan changes billing, high-school cleanup, Discovery or the
current page design; those stay separate approved tranches.
