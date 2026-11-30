import { boardBySlug } from "@/lib/exam-bank";

// Exam paper URL helpers. Papers are addressed by derived, human-readable
// slugs (subject + year + paper number) instead of exposing database ids,
// and all pages resolve them through this module so the rule lives in one place.

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function subjectSlugOf(subject: string): string {
  return slugify(subject);
}

export function paperSlugOf(year: number, paperNumber: string): string {
  return `${year}-${slugify(paperNumber)}`;
}

export function paperUrl(examSlug: string, subject: string, year: number, paperNumber: string): string {
  return `/highschool/exams/${examSlug.toLowerCase()}/${subjectSlugOf(subject)}/${paperSlugOf(year, paperNumber)}`;
}
