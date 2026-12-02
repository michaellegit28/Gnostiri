// build-integration-sql.mjs — emits the SQL that seeds a rebuilt bank into the
// Question table, so the integration can be run from the Supabase SQL editor
// instead of a machine with a working Prisma engine (this box's local engine is
// ARM-incompatible, and DB writes stay owner-side per rules 7/8).
//
// It mirrors tools/pq/integrate-banks.mjs, with one improvement: where a bank
// topic slug has no existing jamb-* child, this generator CREATES one (a
// {code}-{subject}-{slug} child under the subject root) instead of dumping the
// questions into a generic fallback node. Topic creation is idempotent
// (ON CONFLICT DO NOTHING), so an existing tree is never disturbed.
//
// Usage: node tools/pq/build-integration-sql.mjs <subject> [subject ...]
//   (no args = every subject that has a .rebuild.json)

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = new URL("../../", import.meta.url).pathname.replace(/\/$/, "");

// Known mappings to the EXISTING tree (same map integrate-banks.mjs uses). A
// slug that is not here gets its own {code}-{subject}-{slug} child.
const MAP = {
  mathematics: {
    "algebra-foundations": "jamb-mathematics-linear-equations",
    "geometry-trigonometry": "jamb-mathematics-trigonometry",
    "statistics-probability": "jamb-mathematics-probability-and-statistics",
    calculus: "jamb-mathematics-calculus",
    "further-mathematics": "jamb-mathematics-further-mathematics",
    "number-and-numeration": "jamb-mathematics-indices-and-logarithms",
  },
  english: {
    "oral-english": "jamb-english-oral-english",
    "reading-comprehension": "jamb-english-comprehension-and-summary",
    "summary-writing": "jamb-english-comprehension-and-summary",
    "lexis-structure": "jamb-english-vocabulary-and-synonyms",
    "grammar-foundations": "jamb-english-grammar-and-parts-of-speech",
    concord: "jamb-english-grammar-and-parts-of-speech",
    "tenses-and-aspect": "jamb-english-grammar-and-parts-of-speech",
    "punctuation-mechanics": "jamb-english-punctuation-and-mechanics",
    "continuous-writing": "jamb-english-continuous-writing",
  },
  physics: {
    thermodynamics: "jamb-physics-thermodynamics",
    "waves-optics": "jamb-physics-waves-and-sound",
    "electricity-magnetism": "jamb-physics-electric-circuits",
    mechanics: "jamb-physics-motion-and-kinematics",
    "nuclear-quantum-physics": "jamb-physics-nuclear-and-quantum-physics",
    "further-mechanics-fields": "jamb-physics-fields-and-further-mechanics",
  },
  biology: {
    "cell-biology": "jamb-biology-cell-structure",
    "genetics-molecular-biology": "jamb-biology-genetics-and-heredity",
    "ecology-evolution": "jamb-biology-ecology",
    "bioenergetics-biochemistry": "jamb-biology-respiration",
    "human-physiology": "jamb-biology-human-physiology",
    "plant-biology": "jamb-biology-plant-biology",
  },
  chemistry: {
    "stoichiometry-mole": "jamb-chemistry-stoichiometry",
    "acids-bases-salts": "jamb-chemistry-acids-bases-and-salts",
    "chemical-bonding": "jamb-chemistry-chemical-bonding",
    "organic-chemistry": "jamb-chemistry-organic-chemistry",
    "atomic-structure-periodic-table": "jamb-chemistry-atomic-structure",
    "atomic-structure": "jamb-chemistry-atomic-structure",
    periodicity: "jamb-chemistry-atomic-structure",
    "thermodynamics-kinetics": "jamb-chemistry-thermodynamics-and-kinetics",
    electrochemistry: "jamb-chemistry-electrochemistry",
  },
  "agricultural-science": { agriculture: "jamb-agriculture-full-syllabus" },
  economics: {
    microeconomics: "jamb-economics-microeconomics",
    macroeconomics: "jamb-economics-macroeconomics",
  },
  government: { "political-science-government": "jamb-government-full-syllabus" },
};

const SUBJECT_TITLES = {
  mathematics: "Mathematics", english: "English Language", physics: "Physics", biology: "Biology",
  chemistry: "Chemistry", "agricultural-science": "Agricultural Science", economics: "Economics",
  government: "Government", commerce: "Commerce", accounting: "Accounting", geography: "Geography",
  "literature-in-english": "Literature in English",
};

const lit = (s) => {
  if (s === null || s === undefined) return "NULL";
  return `'${String(s).replace(/'/g, "''")}'`;
};
const title = (slug) => slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const requested = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const subjects = requested.length
  ? requested
  : Object.keys(MAP).filter((s) => existsSync(join(ROOT, "content/questions", `${s}.rebuild.json`)));

if (subjects.length === 0) {
  console.error("no rebuild banks found");
  process.exit(1);
}

const out = [];
let grandTotal = 0;
const figureTotal = { n: 0 };

for (const subject of subjects) {
  const bankPath = join(ROOT, "content/questions", `${subject}.rebuild.json`);
  if (!existsSync(bankPath)) { console.error(`missing ${bankPath}`); process.exit(1); }
  const bank = JSON.parse(readFileSync(bankPath, "utf8"));
  const rootId = `jamb-${subject === "agricultural-science" ? "agriculture" : subject === "government" ? "government" : subject === "literature-in-english" ? "literature-in-english" : subject}`;

  // the subject root, then one child per DISTINCT bank slug (created only when
  // the slug has no existing child in the map)
  out.push(`-- ── ${subject}: ${bank.length} questions ──`);
  out.push(`INSERT INTO "Topic" (id, slug, title, domain, "parentId", "orderIndex", "isPublished", "needsVerification")`);
  out.push(`VALUES (${lit(rootId)}, ${lit(rootId)}, ${lit(SUBJECT_TITLES[subject] ?? title(subject))}, 'highschool', NULL, 0, true, true)`);
  out.push(`ON CONFLICT (id) DO NOTHING;`);

  const slugToTopic = new Map();
  for (const row of bank) {
    const slug = String(row.topicSlug);
    if (!slugToTopic.has(slug)) {
      slugToTopic.set(slug, MAP[subject]?.[slug] ?? `jamb-${subject}-${slug}`);
    }
  }
  for (const [slug, topicId] of slugToTopic) {
    out.push(`INSERT INTO "Topic" (id, slug, title, domain, "parentId", "orderIndex", "isPublished", "needsVerification")`);
    out.push(`VALUES (${lit(topicId)}, ${lit(topicId)}, ${lit(title(slug))}, 'highschool', ${lit(rootId)}, 0, true, true)`);
    out.push(`ON CONFLICT (id) DO NOTHING;`);
  }

  // the questions
  const rows = [];
  for (const r of bank) {
    if (!r.correctAnswer || !Array.isArray(r.options) || r.options.length !== 4 || !r.options.includes(r.correctAnswer)) {
      console.error(`refusing to emit: ${subject} row ${r.id} failed the key check`);
      process.exit(1);
    }
    if (r.imageUrl) figureTotal.n += 1;
    rows.push(
      `(${lit(r.id)}, 'highschool', ${lit(slugToTopic.get(r.topicSlug))}, ${lit(r.type ?? "mcq")}, ${lit(r.questionText)}, ` +
        `${lit(r.imageUrl ?? null)}, ${lit(JSON.stringify(r.options))}::json, ${lit(r.correctAnswer)}, ` +
        `${lit(r.explanation ?? null)}, ${lit(r.difficulty ?? "medium")}, ${lit(r.sourceExam ?? null)}, ${lit(1)})`
    );
  }
  out.push(`INSERT INTO "Question" (id, domain, "topicId", type, "questionText", "imageUrl", options, "correctAnswer", explanation, difficulty, "sourceExam", marks) VALUES`);
  out.push(rows.join(",\n"));
  out.push(`ON CONFLICT (id) DO NOTHING;`);
  out.push("");
  grandTotal += bank.length;
}

out.push("-- Verify — every number must be non-zero and figures must be wired:");
out.push('SELECT count(*) AS questions_seeded FROM "Question";');
out.push('SELECT count(*) AS questions_with_figures FROM "Question" WHERE "imageUrl" IS NOT NULL;');
out.push('SELECT t.id, count(*) AS n FROM "Question" q JOIN "Topic" t ON t.id = q."topicId" GROUP BY t.id ORDER BY n DESC;');

const target = join(ROOT, "prisma/owner-sql", `20261202_integrate_${subjects.join("_")}.sql`);
writeFileSync(target, out.join("\n") + "\n", "utf8");
console.log(`wrote ${target} — ${grandTotal} questions across ${subjects.length} subject(s), ${figureTotal.n} figures`);