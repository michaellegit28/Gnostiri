import type { Cup, Standing, SubjectKey } from "./types";

/* ── High School fixtures ───────────────────────────────────────────────────
   A free examination and competition destination: public examinations, subject
   readiness, practice sprints, mock sittings and the league.                    */

export const TIERS = [
  { name: "Initiate", min: 0 },
  { name: "Apprentice", min: 400 },
  { name: "Scholar", min: 1_200 },
  { name: "Fellow", min: 2_600 },
  { name: "Laureate", min: 4_500 },
  { name: "Luminary", min: 7_500 },
];

export function tierFor(points: number) {
  let index = 0;
  for (let i = 0; i < TIERS.length; i++) if (points >= TIERS[i].min) index = i;
  const current = TIERS[index];
  const next = TIERS[index + 1];
  return {
    index,
    current,
    next,
    toNext: next ? next.min - points : 0,
    /** Progress from the current tier's floor to the next tier's floor. */
    within: next ? (points - current.min) / (next.min - current.min) : 1,
  };
}

export const EXAMS = [
  {
    id: "jamb",
    name: "JAMB",
    full: "Unified Tertiary Matriculation Examination",
    month: 4,
    day: 24,
    mode: "Computer-based · 2 h 30 min",
    subjects: ["English", "Physics", "Chemistry", "Biology"],
  },
  {
    id: "waec",
    name: "WAEC",
    full: "West African Senior School Certificate Examination",
    month: 5,
    day: 15,
    mode: "Paper and objective · May–June",
    subjects: ["English", "Mathematics", "Physics", "Chemistry", "Biology", "Economics"],
  },
  {
    id: "neco",
    name: "NECO",
    full: "Senior Secondary Certificate Examination",
    month: 6,
    day: 20,
    mode: "Paper and objective · June–July",
    subjects: ["English", "Mathematics", "Physics", "Chemistry", "Biology", "Economics"],
  },
  {
    id: "gce",
    name: "GCE",
    full: "General Certificate of Education (private candidates)",
    month: 11,
    day: 10,
    mode: "Paper and objective · November",
    subjects: ["English", "Mathematics", "Physics", "Chemistry", "Biology", "Economics"],
  },
];

export const HS_SUBJECTS: { key: SubjectKey; name: string; topics: string[] }[] = [
  { key: "physics", name: "Physics", topics: ["Motion", "Vectors", "Current electricity", "Radioactivity", "Light", "Heat"] },
  { key: "chem", name: "Chemistry", topics: ["Gases", "Redox", "Organic chemistry", "Acids and bases", "Solutions", "Atomic structure"] },
  { key: "bio", name: "Biology", topics: ["Cell biology", "Transport", "Genetics", "Anatomy"] },
  { key: "english", name: "English", topics: ["Comprehension", "Grammar"] },
  { key: "math", name: "Mathematics", topics: ["Algebra", "Statistics", "Coordinate geometry", "Probability", "Mensuration"] },
  { key: "econ", name: "Economics", topics: ["Factors of production", "Market structures", "Demand"] },
];

export const SUBJECT_NAME: Record<SubjectKey, string> = {
  physics: "Physics",
  chem: "Chemistry",
  bio: "Biology",
  math: "Mathematics",
  cs: "Computer science",
  econ: "Economics",
  english: "English",
};

/** Readiness per subject: the score is the last mock, the target is the student's own goal. */
export const READINESS: { key: SubjectKey; name: string; score: number; target: number; delta: number }[] = [
  { key: "physics", name: "Physics", score: 78, target: 85, delta: 6 },
  { key: "chem", name: "Chemistry", score: 64, target: 80, delta: 3 },
  { key: "bio", name: "Biology", score: 82, target: 85, delta: 9 },
  { key: "english", name: "English", score: 58, target: 70, delta: 1 },
];

/** The last six mock sittings, oldest first. */
export const MOCK_HISTORY = [
  { label: "Mock 1", score: 52 },
  { label: "Mock 2", score: 56 },
  { label: "Mock 3", score: 55 },
  { label: "Mock 4", score: 61 },
  { label: "Mock 5", score: 66 },
  { label: "Mock 6", score: 71 },
];

export const SPRINT = {
  title: "Today's sprint",
  subjects: ["Physics", "Chemistry"],
  questions: 10,
  minutes: 12,
  questionOfTheDay: "hs-p3",
};

export const CUPS: Cup[] = [
  {
    id: "speed",
    name: "Speed Cup",
    tagline: "Sixty seconds. As many as you can get right.",
    format: "60-second sprint",
    durationSec: 60,
    questions: 0,
    pointsPerCorrect: 10,
    penaltyPerWrong: 5,
    rules: [
      "One point of time, one question at a time. The clock never pauses.",
      "+10 for a correct answer, −5 for a wrong one. Skipping costs nothing.",
      "A streak of five correct answers doubles the next correct answer.",
    ],
    prize: "The top 10 after four rounds qualify for the national final.",
    startsInMin: 12,
    entrants: 2_310,
  },
  {
    id: "mastery",
    name: "Mastery Cup",
    tagline: "No clock. Ten questions that find your level.",
    format: "Adaptive, untimed",
    durationSec: 0,
    questions: 10,
    pointsPerCorrect: 20,
    penaltyPerWrong: 0,
    rules: [
      "Questions get harder as you answer correctly and easier when you miss.",
      "Each correct answer earns 20 points; a wrong answer earns nothing.",
      "You may review and change an answer before locking it in.",
    ],
    prize: "A score above 160 places you in the Mastery Gold group.",
    startsInMin: 95,
    entrants: 1_480,
  },
  {
    id: "bracket",
    name: "Cohort Bracket",
    tagline: "Eight students, three rounds, one winner.",
    format: "1 v 1 elimination",
    durationSec: 300,
    questions: 5,
    pointsPerCorrect: 15,
    penaltyPerWrong: 0,
    rules: [
      "Five questions in five minutes against one opponent.",
      "Ties are broken by the faster total answer time.",
      "Lose a match and you are out; win three and you take the bracket.",
    ],
    prize: "The winner takes the cohort pennant for the term.",
    startsInMin: 240,
    entrants: 8,
  },
  {
    id: "endurance",
    name: "Endurance Cup",
    tagline: "A season measured in days, not minutes.",
    format: "30-day season",
    durationSec: 0,
    questions: 0,
    pointsPerCorrect: 5,
    penaltyPerWrong: 0,
    rules: [
      "Points come from daily practice, not from a single sitting.",
      "Your five best days count; the rest are discarded.",
      "Missing a day does not reset your score, but it costs the streak bonus.",
    ],
    prize: "The top 50 at the end of the season are listed in the Honours Roll.",
    startsInMin: 1_440,
    entrants: 5_420,
  },
];

export const STANDINGS: Standing[] = [
  { rank: 1, name: "Chinedu Okafor", state: "Enugu", tier: "Laureate", points: 1_640, delta: 2 },
  { rank: 2, name: "Amina Bello", state: "Kaduna", tier: "Laureate", points: 1_590, delta: -1 },
  { rank: 3, name: "Oluwaseun Adeyinka", state: "Oyo", tier: "Fellow", points: 1_470, delta: 1 },
  { rank: 4, name: "Fatima Abdullahi", state: "Kano", tier: "Fellow", points: 1_350, delta: 0 },
  { rank: 5, name: "Kelechi Eze", state: "Rivers", tier: "Fellow", points: 1_290, delta: -2 },
  { rank: 6, name: "Zainab Lawal", state: "Lagos", tier: "Fellow", points: 1_215, delta: 3 },
  { rank: 7, name: "Tolu Adeyemi", state: "Oyo", tier: "Scholar", points: 1_180, delta: 5, you: true },
  { rank: 8, name: "Tunde Bakare", state: "Ogun", tier: "Scholar", points: 1_120, delta: -1 },
  { rank: 9, name: "Ngozi Nwankwo", state: "Anambra", tier: "Scholar", points: 1_085, delta: 0 },
  { rank: 10, name: "Ibrahim Suleiman", state: "Katsina", tier: "Scholar", points: 1_040, delta: 2 },
  { rank: 11, name: "Blessing Etim", state: "Cross River", tier: "Scholar", points: 990, delta: -3 },
  { rank: 12, name: "Seyi Ogunbiyi", state: "Osun", tier: "Scholar", points: 955, delta: 1 },
];

export type BracketMatch = {
  id: string;
  round: "qf" | "sf" | "f";
  a: string;
  b: string;
  winner?: string;
  you?: boolean;
};

export const BRACKET: BracketMatch[] = [
  { id: "qf1", round: "qf", a: "Chinedu Okafor", b: "Blessing Etim", winner: "Chinedu Okafor" },
  { id: "qf2", round: "qf", a: "Tolu Adeyemi", b: "Ibrahim Suleiman", winner: "Tolu Adeyemi", you: true },
  { id: "qf3", round: "qf", a: "Amina Bello", b: "Seyi Ogunbiyi", winner: "Amina Bello" },
  { id: "qf4", round: "qf", a: "Fatima Abdullahi", b: "Ngozi Nwankwo", winner: "Ngozi Nwankwo" },
  { id: "sf1", round: "sf", a: "Chinedu Okafor", b: "Tolu Adeyemi", you: true },
  { id: "sf2", round: "sf", a: "Amina Bello", b: "Ngozi Nwankwo" },
  { id: "f", round: "f", a: "Winner SF1", b: "Winner SF2" },
];

export const CUP_TONE: Record<Cup["id"], string> = {
  speed: "var(--subj-physics)",
  mastery: "var(--subj-math)",
  bracket: "var(--subj-cs)",
  endurance: "var(--gold)",
};
