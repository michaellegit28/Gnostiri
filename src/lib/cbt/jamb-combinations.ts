/**
 * JAMB combinations — how a candidate actually builds a paper, and how a
 * university's requirement actually reads.
 *
 * The owner's brief: group the subject picker by department (Science, Arts &
 * Humanities, Commercial) and attach each course's typical combination, so a
 * candidate who knows the course they want does not have to reconstruct the
 * requirement from memory. A course chip FILLS the three free slots; the
 * candidate can change any of them afterwards — the click always wins, which
 * is the same rule the session builder now enforces.
 *
 * Two honesty rules:
 *   1. every entry names only subjects this platform actually has content
 *      for, and
 *   2. the surface states that requirements vary by university and the
 *      university's own brochure is the authority.
 */

export type DepartmentId = "science" | "arts" | "commercial";

export interface Department {
  id: DepartmentId;
  label: string;
  blurb: string;
}

export const JAMB_DEPARTMENTS: Department[] = [
  {
    id: "science",
    label: "Science",
    blurb: "Biology, Chemistry, Physics and Mathematics — and the courses that need them.",
  },
  {
    id: "arts",
    label: "Arts & Humanities",
    blurb: "Literature, Government, Religious Studies, History and Geography — the arts and social-science route.",
  },
  {
    id: "commercial",
    label: "Commercial",
    blurb: "Accounting, Commerce and Economics. Mathematics (in the Science band) is the core here too.",
  },
];

/** A required subject, or a choice of one from a set. */
export type CombinationPick = string | { oneOf: string[] };

export interface CourseCombination {
  id: string;
  name: string;
  department: DepartmentId;
  /** The three free slots, in the order a university lists them. */
  picks: CombinationPick[];
  note?: string;
}

/**
 * The course list, subject-slug form (the topic id is `jamb-<slug>`).
 * `oneOf` marks a slot where more than one subject is accepted.
 */
export const JAMB_COURSES: CourseCombination[] = [
  // ---- Science ----
  { id: "medicine", name: "Medicine & Surgery", department: "science", picks: ["biology", "chemistry", "physics"] },
  { id: "nursing", name: "Nursing", department: "science", picks: ["biology", "chemistry", "physics"], note: "Mathematics is accepted by many schools in place of Physics." },
  { id: "pharmacy", name: "Pharmacy", department: "science", picks: ["biology", "chemistry", "physics"] },
  { id: "physiology", name: "Physiology", department: "science", picks: ["biology", "chemistry", { oneOf: ["physics", "mathematics"] }] },
  { id: "engineering", name: "Engineering (all branches)", department: "science", picks: ["mathematics", "physics", "chemistry"] },
  { id: "computer-science", name: "Computer Science", department: "science", picks: ["mathematics", "physics", { oneOf: ["chemistry", "biology"] }] },
  { id: "biochemistry", name: "Biochemistry", department: "science", picks: ["biology", "chemistry", { oneOf: ["physics", "mathematics"] }] },
  { id: "microbiology", name: "Microbiology", department: "science", picks: ["biology", "chemistry", { oneOf: ["physics", "mathematics"] }] },
  { id: "geology", name: "Geology", department: "science", picks: ["mathematics", "physics", "chemistry"], note: "Geography is accepted by several schools in place of Chemistry." },
  { id: "statistics", name: "Statistics", department: "science", picks: ["mathematics", "physics", "chemistry"], note: "Economics is accepted in place of Chemistry by several schools." },
  {
    id: "agriculture",
    name: "Agriculture",
    department: "science",
    picks: ["chemistry", "biology", { oneOf: ["agricultural-science", "mathematics", "economics"] }],
    note: "Agricultural Science itself is accepted for this course.",
  },

  // ---- Arts & Humanities ----
  { id: "law", name: "Law", department: "arts", picks: ["literature-in-english", "government", { oneOf: ["history", "christian-religious-studies", "islamic-religious-studies", "geography", "economics"] }] },
  { id: "english-literary", name: "English & Literary Studies", department: "arts", picks: ["literature-in-english", "government", { oneOf: ["history", "christian-religious-studies", "islamic-religious-studies", "geography", "economics"] }] },
  { id: "history-int", name: "History & International Studies", department: "arts", picks: ["history", "government", { oneOf: ["literature-in-english", "christian-religious-studies", "islamic-religious-studies", "geography", "economics"] }] },
  { id: "religious-studies", name: "Religious Studies", department: "arts", picks: ["christian-religious-studies", "government", { oneOf: ["literature-in-english", "islamic-religious-studies", "history", "geography"] }], note: "Islamic Religious Studies is accepted in place of Christian Religious Studies." },
  { id: "fine-arts", name: "Fine & Applied Arts", department: "arts", picks: ["fine-art", { oneOf: ["literature-in-english", "christian-religious-studies", "islamic-religious-studies", "government", "history", "geography"] }, { oneOf: ["literature-in-english", "christian-religious-studies", "islamic-religious-studies", "government", "history", "geography", "economics"] }] },
  {
    id: "mass-communication",
    name: "Mass Communication",
    department: "arts",
    picks: ["literature-in-english", "government", { oneOf: ["christian-religious-studies", "islamic-religious-studies", "history", "geography", "economics"] }],
    note: "Requirements vary widely — some schools ask for a science subject.",
  },

  // ---- Commercial ----
  { id: "accounting", name: "Accounting", department: "commercial", picks: ["mathematics", "economics", { oneOf: ["accounting", "commerce", "government"] }] },
  { id: "business-admin", name: "Business Administration", department: "commercial", picks: ["mathematics", "economics", { oneOf: ["accounting", "commerce", "government"] }] },
  { id: "banking-finance", name: "Banking & Finance", department: "commercial", picks: ["mathematics", "economics", { oneOf: ["accounting", "commerce"] }] },
  { id: "marketing", name: "Marketing", department: "commercial", picks: ["mathematics", "economics", { oneOf: ["commerce", "accounting", "government"] }] },
  { id: "economics", name: "Economics", department: "commercial", picks: ["mathematics", "economics", { oneOf: ["government", "geography", "commerce", "accounting"] }] },
];

/** Subject → its department band. English is never in a band: it is compulsory. */
export const SUBJECT_DEPARTMENT: Record<string, DepartmentId> = {
  mathematics: "science",
  physics: "science",
  chemistry: "science",
  biology: "science",
  "agricultural-science": "science",
  "literature-in-english": "arts",
  history: "arts",
  government: "arts",
  "christian-religious-studies": "arts",
  "islamic-religious-studies": "arts",
  geography: "arts",
  "fine-art": "arts",
  accounting: "commercial",
  commerce: "commercial",
  economics: "commercial",
};

/** The conventional order inside each band, matching a registration form. */
export const SUBJECT_BAND_ORDER: Record<DepartmentId, string[]> = {
  science: ["mathematics", "physics", "chemistry", "biology", "agricultural-science"],
  arts: ["literature-in-english", "history", "government", "christian-religious-studies", "islamic-religious-studies", "geography", "fine-art"],
  commercial: ["accounting", "commerce", "economics"],
};

/** Notes shown under the band selector — the cross-cutting subjects. */
export const BAND_NOTES: Partial<Record<DepartmentId, string>> = {
  science: "Geography (Arts band) is accepted by several schools for Geology and Environmental Science.",
  commercial: "Mathematics sits in the Science band and is also the core of every commercial course.",
};

export const COMBINATION_DISCLAIMER =
  "Typical requirements — always check your chosen university's brochure for the exact combination.";

/** The subject slug a topic id carries (`jamb-<slug>`). */
export function subjectSlugOf(topicId: string): string {
  return topicId.replace(/^[a-z0-9]+-/, "");
}

/** A topic id for a subject slug, the way the seeder and the boards build it. */
export function topicIdOfSlug(slug: string): string {
  return `jamb-${slug}`;
}

export interface ResolvedCombination {
  /** The topic ids to put in the free slots, in the combination's order. */
  ids: string[];
  /** Human notes: what the requirement needs and which slot is a choice. */
  label: string;
  /** Required subjects with no content on the platform yet. */
  missing: string[];
}

/**
 * Fill the free slots for a course. `available` is the list of subject topic
 * ids the board actually has content for; an OR-group takes the first
 * available subject, and anything still unsatisfiable is reported rather
 * than silently swapped for something the university did not ask for.
 */
export function resolveCombination(
  course: CourseCombination,
  available: string[]
): ResolvedCombination {
  const ids: string[] = [];
  const missing: string[] = [];
  const labelParts: string[] = [];

  for (const pick of course.picks) {
    if (typeof pick === "string") {
      const id = topicIdOfSlug(pick);
      if (available.includes(id)) ids.push(id);
      else missing.push(pick);
      labelParts.push(titleCase(pick));
      continue;
    }
    const chosen = pick.oneOf.find((s) => available.includes(topicIdOfSlug(s)));
    if (chosen) {
      ids.push(topicIdOfSlug(chosen));
      labelParts.push(`${titleCase(chosen)} (or ${pick.oneOf.slice(1).map(titleCase).join(" / ")})`);
    } else {
      missing.push(...pick.oneOf);
      labelParts.push(pick.oneOf.map(titleCase).join(" or "));
    }
  }

  return { ids, label: labelParts.join(" · "), missing };
}

const SMALL_WORDS = new Set(["in", "of", "and", "the", "for", "a", "an"]);

/** "christian-religious-studies" → "Christian Religious Studies"; "literature-in-english" → "Literature in English". */
export function titleCaseSlug(slug: string): string {
  return slug
    .split("-")
    .map((w, i) => {
      const lower = w.toLowerCase();
      if (i > 0 && SMALL_WORDS.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

function titleCase(slug: string): string {
  return titleCaseSlug(slug);
}