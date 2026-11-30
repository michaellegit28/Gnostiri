-- Diagram support for questions (owner directive: biology, chemistry and other
-- diagram subjects must be able to carry an image with the question).
--
-- Additive and idempotent: one nullable image column (a public URL — Supabase
-- Storage, Cloudinary, or any CDN the ingest pipeline is configured with).
-- Existing text-only questions are unaffected (NULL = no diagram).

ALTER TABLE "Question" ADD COLUMN IF NOT EXISTS "imageUrl" TEXT;

CREATE INDEX IF NOT EXISTS "Question_imageUrl_idx" ON "Question"("imageUrl") WHERE "imageUrl" IS NOT NULL;