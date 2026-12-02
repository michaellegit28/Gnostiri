// seed-rebuild.mjs — seeds the rebuilt banks into the live database over the
// service-role REST endpoint, so the integration does not need a machine with a
// working Prisma engine (this box's local engine is ARM-incompatible).
//
// It mirrors tools/pq/build-integration-sql.mjs exactly — same topic map, same
// ids, same row shape — but POSTs JSON arrays to PostgREST with
// `resolution=merge-duplicates`, so every row is an idempotent upsert keyed on
// the primary key. A re-run can never duplicate a question or disturb an
// existing topic.
//
// Usage: set -a; . ./.env; set +a; node tools/pq/seed-rebuild.mjs <subject> [...]
// (no args = every subject with a .rebuild.json)

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");

// the same map build-integration-sql.mjs uses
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
  "christian-religious-studies": "Christian Religious Studies",
  "islamic-religious-studies": "Islamic Religious Studies",
};

const title = (slug) => slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const requested = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const { existsSync } = await import("node:fs");
const subjects = requested.length
  ? requested
  : Object.keys(MAP).filter((s) => existsSync(join(ROOT, "content/questions", `${s}.rebuild.json`)));

const url = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const key = process.env.SUPABASE_SECRET || "";
if (!url || !key) {
  console.error("SUPABASE_URL and SUPABASE_SECRET must be set (source ./.env)");
  process.exit(1);
}

async function upsert(table, rows) {
  const res = await fetch(`${url}/rest/v1/${table}`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify(rows),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${table}: HTTP ${res.status} — ${text.slice(0, 300)}`);
  }
  return res.status;
}

let grandTopics = 0;
let grandRows = 0;

for (const subject of subjects) {
  const bank = JSON.parse(readFileSync(join(ROOT, "content/questions", `${subject}.rebuild.json`), "utf8"));
  const boardId = "jamb"; // every rebuild bank is a JAMB bank; the root hangs off the board root
  const rootId = `${boardId}-${subject}`;

  // the subject root, then one child per distinct bank slug (created only when
  // the slug has no existing child in the map)
  const slugToTopic = new Map();
  for (const row of bank) {
    const slug = String(row.topicSlug);
    if (!slugToTopic.has(slug)) slugToTopic.set(slug, MAP[subject]?.[slug] ?? `jamb-${subject}-${slug}`);
  }

  const topics = [
    // the root MUST hang off the board root: the CBT picker reads the direct
    // children of the board topic, so a root with parentId null is invisible
    { id: rootId, slug: rootId, title: SUBJECT_TITLES[subject] ?? title(subject), domain: "highschool", parentId: boardId, orderIndex: 0, isPublished: true, needsVerification: true },
  ];
  // Deduplicate by id: several slugs can map to the same existing child
  // (chemistry's atomic-structure, periodicity and
  // atomic-structure-periodic-table all resolve to one topic), and PostgREST
  // refuses a batch that would touch the same row twice.
  const seen = new Set([rootId]);
  for (const [slug, topicId] of slugToTopic) {
    if (seen.has(topicId)) continue;
    seen.add(topicId);
    topics.push({ id: topicId, slug: topicId, title: title(slug), domain: "highschool", parentId: rootId, orderIndex: 0, isPublished: true, needsVerification: true });
  }

  const rows = bank.map((r) => {
    if (!Array.isArray(r.options) || r.options.length !== 4 || !r.options.includes(r.correctAnswer)) {
      throw new Error(`${subject} row ${r.id} failed the key check`);
    }
    return {
      id: r.id,
      domain: "highschool",
      topicId: slugToTopic.get(r.topicSlug),
      type: r.type ?? "mcq",
      questionText: r.questionText,
      imageUrl: r.imageUrl ?? null,
      options: r.options,
      correctAnswer: r.correctAnswer,
      explanation: r.explanation ?? null,
      difficulty: r.difficulty ?? "medium",
      sourceExam: r.sourceExam ?? null,
      marks: 1,
    };
  });

  const t = await upsert("Topic", topics);
  const q = await upsert("Question", rows);
  grandTopics += topics.length;
  grandRows += rows.length;
  console.log(`  ${subject.padEnd(20)} topics ${t} (${topics.length}) · questions ${q} (${rows.length})`);
}

console.log(`seeded ${grandRows} questions and ${grandTopics} topics across ${subjects.length} subject(s)`);