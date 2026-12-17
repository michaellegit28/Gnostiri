/* ─────────────────────────────────────────────────────────────────────────────
   TYPES
   The shapes the prototype's fixtures take. They are also the proposed shapes
   for the product: each capability's workspace reads one of these, and the
   implementation plan maps each one onto the app's existing models.
   ──────────────────────────────────────────────────────────────────────────── */

export type DestId = "highschool" | "university" | "discovery";

export type CapabilityId =
  | "tutor"
  | "professor"
  | "pdf"
  | "research"
  | "lecture"
  | "notes"
  | "questions"
  | "assess"
  | "knowledge";

export type SubjectKey = "physics" | "chem" | "bio" | "math" | "cs" | "econ" | "english";

/** How well a concept is known. Never colour alone: each state has a label. */
export type NodeState = "new" | "learning" | "mastered" | "due";

export type DiagramId = "coil" | "capacitor" | "harmonics" | "scatter";

/* ── Rich text ──────────────────────────────────────────────────────────────
   One block format for everything the AI writes on a board or in a reader. */

export type Block =
  | { t: "p"; text: string }
  | { t: "h"; text: string }
  | { t: "list"; items: string[] }
  | { t: "formula"; text: string; note?: string }
  | { t: "steps"; title: string; items: string[] }
  | { t: "callout"; kind: "insight" | "note" | "warning"; title: string; text: string }
  | { t: "compare"; left: { title: string; items: string[] }; right: { title: string; items: string[] } }
  | { t: "diagram"; id: DiagramId; caption: string };

/* ── Contexts and sources ─────────────────────────────────────────────────── */

/** What the AI is working on: an exam subject, a course, or an open topic. */
export type Context = {
  id: string;
  dest: DestId;
  kind: "exam" | "course" | "topic";
  title: string;
  /** "PHY 204", "JAMB Physics" — the code a student would say out loud. */
  code?: string;
  /** One line for a switcher: "PHY 204 · Electromagnetism". */
  line: string;
  subject: SubjectKey;
};

/** Something a student has that the AI can read. */
export type Source = {
  id: string;
  dest: DestId;
  contextId: string;
  kind: "document" | "lecture" | "note";
  subject: SubjectKey;
  title: string;
  /** "6 pages", "6 min", "11 lines". */
  meta: string;
  /** Where it came from: "Your upload", "Recorded in class", "Written by you". */
  origin: string;
};

/* ── Tutor ────────────────────────────────────────────────────────────────── */

export type TutorStep = {
  id: string;
  /** What the tutor asks for at this step. */
  ask: string;
  /** Keyword groups. An answer is on track when it contains one word from every group. */
  expect: string[][];
  /** The tutor's annotation when the step is right. */
  good: string;
  /** Hint ladder: a question, then a scaffold, then the step itself. */
  nudge: string;
  scaffold: string;
  reveal: string;
  /** Specific replies to the mistakes students actually make. */
  traps: { match: string[]; reply: string }[];
};

export type TutorProblem = {
  id: string;
  dest: DestId;
  contextId: string;
  subject: SubjectKey;
  title: string;
  source: string;
  stem: string;
  given: string[];
  goal: string;
  diagram?: { id: DiagramId; caption: string };
  steps: TutorStep[];
  answer: string;
  takeaway: string;
  asks: { q: string; a: string }[];
  /** The concept this problem belongs to, on the Knowledge map. */
  nodeId: string;
};

/* ── Professor ────────────────────────────────────────────────────────────── */

export type LectureSegment = {
  id: string;
  title: string;
  minutes: number;
  /** The professor's prose. */
  say: string;
  /** What is on the board at the standard depth. */
  board: Block[];
  /** "Simpler": replaces the board. */
  simple?: Block[];
  /** "Deeper": appended to the board. */
  deep?: Block[];
  checkpoint?: { q: string; options: string[]; key: number; why: string; reteach: string };
  asks: { q: string; a: string }[];
};

export type Lecture = {
  id: string;
  dest: DestId;
  contextId: string;
  subject: SubjectKey;
  title: string;
  course: string;
  minutes: number;
  level: string;
  summary: string;
  segments: LectureSegment[];
  nodeIds: string[];
};

/* ── PDF Intelligence ─────────────────────────────────────────────────────── */

export type DocPara = { id: string; page: number; text: string };
export type DocSection = { id: string; page: number; heading: string; paras: DocPara[] };

export type Doc = Source & {
  kind: "document";
  pages: number;
  author: string;
  year: string;
  sections: DocSection[];
  summary: { sectionId: string; text: string }[];
  concepts: { id: string; term: string; def: string; sectionId: string }[];
  asks: { q: string; a: string; cites: string[] }[];
};

/* ── Research Assistant ───────────────────────────────────────────────────── */

export type Stance = "supports" | "contradicts" | "mentions" | "silent";

export type ResearchSource = {
  id: string;
  title: string;
  authors: string;
  year: string;
  venue: string;
  kind: "journal" | "report" | "news" | "book" | "preprint";
  quality: "reviewed" | "not-reviewed" | "opinion";
  snippet: string;
};

export type ResearchClaim = {
  id: string;
  text: string;
  /** The assistant's reading: one stance per source. The student can overrule any cell. */
  cells: Record<string, Stance>;
  /** The sentence that justifies a stance, per source. */
  quotes: Record<string, string>;
};

export type Research = {
  id: string;
  dest: DestId;
  contextId: string;
  subject: SubjectKey;
  question: string;
  threads: string[];
  sources: ResearchSource[];
  claims: ResearchClaim[];
  /** A synthesis with [n] markers that refer to the sources, in order. */
  synthesis: string;
  tension: { claimId: string; text: string };
};

/* ── Lecture Transcription ────────────────────────────────────────────────── */

export type MomentKind = "definition" | "question" | "example" | "decision" | "emphasis" | "insight" | "mine";

export type TranscriptLine = { id: string; t: number; speaker: string; text: string };
export type Moment = { id: string; t: number; kind: MomentKind; text: string };
export type LectureNote = { id: string; t: number; heading: string; text: string; from: string[] };

export type Transcript = Source & {
  kind: "lecture";
  /** Seconds. */
  duration: number;
  speakers: { id: string; name: string; role: string }[];
  lines: TranscriptLine[];
  moments: Moment[];
  notes: LectureNote[];
};

/* ── Intelligent Notes ────────────────────────────────────────────────────── */

export type NoteGroup = { id: string; heading: string; lines: number[]; why: string };
export type NoteLink = { id: string; nodeId: string; label: string; why: string };
export type NoteGap = { id: string; text: string; suggest: string };
export type NoteCard = { id: string; front: string; back: string };

export type NoteProposal = {
  summary: string;
  groups: NoteGroup[];
  links: NoteLink[];
  gaps: NoteGap[];
  cards: NoteCard[];
};

export type NoteDoc = Source & {
  kind: "note";
  lines: string[];
  proposal: NoteProposal;
};

/* ── Question Generator ───────────────────────────────────────────────────── */

export type Candidate = {
  id: string;
  sourceId: string;
  dest: DestId;
  subject: SubjectKey;
  type: "mcq" | "short" | "structured";
  stem: string;
  options?: string[];
  key: string;
  rationale: string;
  level: "recall" | "apply" | "analyse";
  difficulty: 1 | 2 | 3;
  /** Where in the source the question comes from: "p. 3 · Faraday's law". */
  anchor: string;
  /** Production policy: nothing is "verified" by the model alone. */
  check: "machine-checked" | "needs-review";
};

/* ── Assessments ──────────────────────────────────────────────────────────── */

export type AssessItem = {
  id: string;
  kind: "mcq";
  topic: string;
  nodeId?: string;
  stem: string;
  options: string[];
  key: number;
  marks: number;
  why: string;
};

export type RubricCriterion = {
  id: string;
  text: string;
  marks: number;
  /** Words that show the criterion was met. */
  lookFor: string[];
  feedback: string;
};

export type Sitting = {
  id: string;
  dest: DestId;
  contextId: string;
  subject: SubjectKey;
  title: string;
  mode: "timed" | "untimed";
  /** Seconds; ignored when untimed. */
  duration: number;
  items: AssessItem[];
  written: { id: string; topic: string; nodeId?: string; stem: string; marks: number; rubric: RubricCriterion[] };
};

/* ── Knowledge Connections ────────────────────────────────────────────────── */

export type KNode = {
  id: string;
  label: string;
  subject: SubjectKey;
  course?: string;
  /** Position on a 1000 × 620 canvas. Hand-placed: no physics engine. */
  x: number;
  y: number;
  state: NodeState;
  /** 0–1. */
  mastery: number;
  blurb: string;
  evidence: { kind: "question" | "note" | "lecture" | "pdf" | "tutor"; label: string; to?: string }[];
};

export type KEdge = { from: string; to: string; kind: "prereq" | "related" | "bridge"; why?: string };

export type KGraph = {
  id: string;
  dest: DestId;
  title: string;
  nodes: KNode[];
  edges: KEdge[];
  next: { nodeId: string; why: string }[];
  bridges: { id: string; label: string; nodes: string[]; why: string }[];
  gaps: { nodeId: string; why: string }[];
};
