/* Shared shapes for the prototype's fixtures. The content is original and
   written for this prototype; it is not a copy of any production record. */

export type DestId = "highschool" | "university" | "discovery";

export type SubjectKey = "physics" | "chem" | "bio" | "math" | "cs" | "econ" | "english";

export type Question = {
  id: string;
  subject: string;
  topic: string;
  /** JAMB, WAEC, NECO… for High School; a course code for University. */
  exam?: string;
  year?: number;
  difficulty: 1 | 2 | 3;
  stem: string;
  options: [string, string, string, string];
  /** Index of the correct option. */
  answer: 0 | 1 | 2 | 3;
  explanation: string;
};

export type Block =
  | { t: "p"; text: string }
  | { t: "h"; text: string }
  | { t: "list"; items: string[] }
  | { t: "formula"; text: string; note?: string }
  | { t: "example"; title: string; steps: string[]; answer: string }
  | { t: "callout"; kind: "insight" | "note" | "warning"; title: string; text: string };

export type Lesson = {
  id: string;
  title: string;
  minutes: number;
  summary: string;
  body: Block[];
  /** Ids of questions used for "Check your understanding". */
  check: string[];
  keyTerms: { term: string; def: string }[];
};

export type CourseStatus = "on-track" | "due" | "behind";

export type Course = {
  code: string;
  title: string;
  units: number;
  subject: SubjectKey;
  lecturer: string;
  progress: number;
  status: CourseStatus;
  dueLabel?: string;
  nextLessonId: string;
  /** Syllabus rows. `lessons` are the ids that exist in this prototype. */
  outline: { week: number; title: string; lessons: string[] }[];
  lessons: Lesson[];
  resources: string[];
};

export type LibraryFormat = "textbook" | "past-paper" | "notes" | "video" | "book";

export type LibraryItem = {
  id: string;
  collection: DestId;
  title: string;
  author: string;
  year: number;
  format: LibraryFormat;
  course?: string;
  subject?: SubjectKey;
  length: string;
  /** "CC BY 4.0", "Public domain", "Library licence", … */
  license: string;
  open: boolean;
  blurb: string;
  toc: string[];
  /** A short sample for open items. Licensed items show a request flow instead. */
  excerpt?: Block[];
};

export type Field = "Natural sciences" | "Mathematics" | "Computing" | "Society" | "History";

export type Topic = {
  slug: string;
  title: string;
  field: Field;
  subject: SubjectKey;
  summary: string;
  /** One question that the topic is built around. */
  spark: string;
  lessons: Lesson[];
  related: string[];
};

export type LearningPath = {
  id: string;
  title: string;
  promise: string;
  topics: string[];
  level: "Introductory" | "Intermediate";
};

export type Cup = {
  id: "speed" | "mastery" | "bracket" | "endurance";
  name: string;
  tagline: string;
  format: string;
  /** Seconds for the whole sitting; 0 means untimed. */
  durationSec: number;
  questions: number;
  pointsPerCorrect: number;
  penaltyPerWrong: number;
  rules: string[];
  prize: string;
  startsInMin: number;
  entrants: number;
};

export type Standing = {
  rank: number;
  name: string;
  state: string;
  tier: string;
  points: number;
  delta: number;
  you?: boolean;
};

export type Hall = {
  id: string;
  course: string;
  title: string;
  /** Days from today. */
  inDays: number;
  time: string;
  durationMin: number;
  seats: number;
  taken: number;
  status: "open" | "live" | "closed";
  questionIds: string[];
};

export type Group = {
  id: string;
  name: string;
  course: string;
  members: number;
  max: number;
  schedule: string;
  next: string;
  activity: string;
  people: string[];
};

export type Thread = {
  id: string;
  course: string;
  title: string;
  author: string;
  ago: string;
  replies: number;
  excerpt: string;
  tags: string[];
};

export type PlanItem = {
  kind: "lesson" | "practice" | "group" | "deadline" | "hall" | "rest";
  title: string;
  meta: string;
  to?: string;
  minutes?: number;
};
