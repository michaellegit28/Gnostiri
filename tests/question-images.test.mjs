// Contract tests for diagram support (owner directive: biology, chemistry and
// other diagram subjects must carry an image with the question).
//
// The column is additive and owner-applied; every reader renders nothing when
// the image is absent, so text-only questions are untouched.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const q = (p) => readFileSync(ROOT + p, "utf8");

const SCHEMA = "prisma/schema.prisma";
const MIGRATION = "prisma/migrations/20261130100000_question_images/migration.sql";
const FIGURE = "src/components/exam/QuestionFigure.tsx";

test("Question carries a nullable image column, added idempotently", () => {
  const schema = q(SCHEMA);
  const model = schema.slice(schema.indexOf("model Question {"));
  assert.match(model, /imageUrl\s+String\?/, "one nullable image URL");
  const sql = q(MIGRATION);
  assert.match(sql, /ALTER TABLE "Question" ADD COLUMN IF NOT EXISTS "imageUrl" TEXT/, "added idempotently");
  assert.match(sql, /CREATE INDEX IF NOT EXISTS "Question_imageUrl_idx"[\s\S]*WHERE "imageUrl" IS NOT NULL/, "with a partial index so NULLs stay cheap");
  assert.doesNotMatch(sql, /DROP COLUMN|DROP TABLE|TRUNCATE/, "no destructive statement");
});

test("the manifest carries the image so every surface receives it", () => {
  const src = q("src/lib/exam-manifest.ts");
  assert.match(src, /imageUrl: string \| null;/, "the manifest type declares it");
  assert.match(src, /select: \{ id: true, questionText: true, options: true, hint: true, imageUrl: true \}/, "the query selects it");
  assert.match(src, /imageUrl: row\.imageUrl/, "and the payload maps it");
});

test("every question surface renders the figure", () => {
  const surfaces = [
    "src/app/highschool/exams/[exam]/[subject]/[paper]/take/AttemptClient.tsx",
    "src/app/highschool/practice/[exam]/[topic]/PracticeRunner.tsx",
    "src/app/highschool/[exam]/[subject]/[topic]/quiz/QuizClient.tsx",
    "src/app/highschool/study/[subject]/[topic]/quiz/MasterQuizClient.tsx",
    "src/app/highschool/practice/[exam]/[topic]/print/page.tsx",
  ];
  for (const surface of surfaces) {
    const src = q(surface);
    assert.match(src, /<QuestionFigure[\s/]/, `${surface} renders the diagram`);
  }
});

test("the figure is inert for text-only questions and accessible", () => {
  const src = q(FIGURE);
  assert.match(src, /if \(!imageUrl\) return null;/, "no image → nothing rendered");
  assert.match(src, /alt=\{alt\}/, "the alt text is the question's own text");
  assert.match(src, /loading="lazy"/, "images load lazily — text questions never pay for them");
  assert.match(src, /object-contain/, "diagrams keep their aspect ratio");
});