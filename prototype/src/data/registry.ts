import {
  AudioLines,
  ClipboardCheck,
  FileSearch,
  Lightbulb,
  ListChecks,
  Microscope,
  Network,
  NotebookPen,
  Presentation,
  type LucideIcon,
} from "lucide-react";
import { daysUntil, nextAnnual } from "../lib/utils";
import type { CapabilityId, Context, DestId } from "./types";

/* ─────────────────────────────────────────────────────────────────────────────
   REGISTRY
   The three divisions, the nine capabilities, and the contexts the AI works
   on. Navigation, the command palette, the front door and the design-system
   page are all generated from this file, so a capability is named in one place.
   ──────────────────────────────────────────────────────────────────────────── */

export type Division = {
  id: DestId;
  name: string;
  home: string;
  /** CSS colour token: "--uni-accent". */
  token: string;
  tagline: string;
  promise: string;
  temper: string;
  /** What the student has going on here, in a few words. */
  status: () => string;
  /** How this division speaks. Copy is data, not markup. */
  voice: {
    hello: string;
    /** The label on the "ask" affordance. */
    ask: string;
    /** What the tutor is called. */
    tutor: string;
    /** What the professor is called. */
    professor: string;
    /** The student's own notes. */
    notes: string;
    /** The word for a piece of working. */
    working: string;
    done: string;
  };
};

export const DIVISIONS: Division[] = [
  {
    id: "highschool",
    name: "High School",
    home: "/highschool",
    token: "--hs-accent",
    tagline: "Practise, sit mocks, and climb.",
    promise: "Exam practice that knows what you keep forgetting: one question at a time, with a coach that gives hints, not answers.",
    temper: "Round, large and bright. Controls are thumb-sized and the copy is short.",
    status: () => `${daysUntil(nextAnnual(4, 24))} days to JAMB`,
    voice: {
      hello: "Ready to roll?",
      ask: "Ask Gnostiri",
      tutor: "Coach",
      professor: "Teacher",
      notes: "My notes",
      working: "Working",
      done: "Nailed it",
    },
  },
  {
    id: "university",
    name: "University",
    home: "/university",
    token: "--uni-accent",
    tagline: "Courses, research and the work that is due.",
    promise: "A workspace for each course: the papers you read, the lectures you record, the problems you work, and the connections between them.",
    temper: "Tight, square and dense. More information per screen, more keyboard, less decoration.",
    status: () => "3 due this week",
    voice: {
      hello: "Good to see you.",
      ask: "Ask or search",
      tutor: "Tutor",
      professor: "Professor",
      notes: "Notes",
      working: "Derivation",
      done: "Complete",
    },
  },
  {
    id: "discovery",
    name: "Discovery",
    home: "/discovery",
    token: "--disc-accent",
    tagline: "Start with a question. Follow it.",
    promise: "Open learning with no syllabus: ask anything, follow the trail, and watch the ideas connect.",
    temper: "Open and soft. More space, larger type, a starfield, and questions set in the serif.",
    status: () => "1 trail in progress",
    voice: {
      hello: "What are you curious about?",
      ask: "Ask anything",
      tutor: "Guide",
      professor: "Explainer",
      notes: "Field notes",
      working: "Trail",
      done: "Followed through",
    },
  },
];

export const divisionById = (id: DestId): Division => DIVISIONS.find((d) => d.id === id)!;

export type GroupId = "understand" | "capture" | "create" | "prove" | "connect";

export const GROUPS: { id: GroupId; label: string; verb: string }[] = [
  { id: "understand", label: "Understand", verb: "Understand" },
  { id: "capture", label: "Capture", verb: "Capture" },
  { id: "create", label: "Create", verb: "Create" },
  { id: "prove", label: "Prove", verb: "Prove" },
  { id: "connect", label: "Connect", verb: "Connect" },
];

export type Capability = {
  id: CapabilityId;
  group: GroupId;
  icon: LucideIcon;
  /** What the student calls it in each division. */
  name: Record<DestId, string>;
  /** The phone tab bar label, where space is tight. */
  short: Record<DestId, string>;
  promise: Record<DestId, string>;
  /** The interaction pattern, in one line. */
  pattern: string;
  /** What the AI is allowed to do here, in one line. */
  role: string;
  /** The divisions that feature it in their primary navigation. Every
      capability exists in every division; these are the ones put first. */
  featured: DestId[];
};

export const CAPABILITIES: Capability[] = [
  {
    id: "tutor",
    group: "understand",
    icon: Lightbulb,
    name: { highschool: "Tutor", university: "Tutor", discovery: "Guide" },
    short: { highschool: "Tutor", university: "Tutor", discovery: "Guide" },
    promise: {
      highschool: "Stuck on a question? Work it out one step at a time. Hints only when you ask.",
      university: "Work a problem with a tutor that reads your reasoning, not only your answer.",
      discovery: "Follow a question. The guide asks as much as it answers.",
    },
    pattern: "A problem board: your working in steps, the tutor's notes in the margin, and a hint ladder you control.",
    role: "Asks, annotates your steps and gives hints. It does not hand over the answer until you ask for the last hint.",
    featured: ["highschool", "university", "discovery"],
  },
  {
    id: "professor",
    group: "understand",
    icon: Presentation,
    name: { highschool: "Teacher", university: "Professor", discovery: "Explainer" },
    short: { highschool: "Teacher", university: "Professor", discovery: "Explainer" },
    promise: {
      highschool: "A short lesson on a topic, with a question at every stop.",
      university: "A lecture you can interrupt. Ask why, slow it down, or go deeper.",
      discovery: "One idea, explained from the beginning, at your pace.",
    },
    pattern: "A board that builds segment by segment, with checkpoints, three depths and an aside whenever you interrupt.",
    role: "Writes the board, checks understanding and answers asides. It does not move on until you do.",
    featured: ["university", "discovery"],
  },
  {
    id: "pdf",
    group: "capture",
    icon: FileSearch,
    name: { highschool: "PDF helper", university: "PDF Intelligence", discovery: "PDF reader" },
    short: { highschool: "PDF", university: "PDF", discovery: "PDF" },
    promise: {
      highschool: "Turn a handout or a past paper into a summary, the key terms and questions to try.",
      university: "Read a paper beside its summary, its concepts and the questions it can generate.",
      discovery: "Read anything, with the key ideas and the questions it raises.",
    },
    pattern: "A reader with an intelligence rail: summary, concepts, questions and grounded answers, each anchored to a page.",
    role: "Extracts, summarises and answers from the document only. Every claim carries a page.",
    featured: ["university"],
  },
  {
    id: "lecture",
    group: "capture",
    icon: AudioLines,
    name: { highschool: "Class notes", university: "Lecture Transcription", discovery: "Talks" },
    short: { highschool: "Class", university: "Lectures", discovery: "Talks" },
    promise: {
      highschool: "Turn a recorded class into a transcript, the key moments and clean notes.",
      university: "A transcript that follows the recording, with the definitions and decisions marked.",
      discovery: "A talk, transcribed, with the ideas that matter marked as they are said.",
    },
    pattern: "A transcript synced to a timeline, a rail of moments, and notes that build as the recording plays.",
    role: "Transcribes, marks moments and writes notes. You can correct any line; the notes follow.",
    featured: ["university"],
  },
  {
    id: "notes",
    group: "capture",
    icon: NotebookPen,
    name: { highschool: "My notes", university: "Intelligent Notes", discovery: "Field notes" },
    short: { highschool: "Notes", university: "Notes", discovery: "Notes" },
    promise: {
      highschool: "Your notes, tidied into headings, with cards to revise from.",
      university: "Notes that organise themselves, link to what you know, and show what is missing.",
      discovery: "Field notes that sort themselves and keep your questions.",
    },
    pattern: "Your words, unchanged; a proposal you accept piece by piece; links, gaps and review cards.",
    role: "Proposes structure, links and cards. It never rewrites or deletes your words.",
    featured: ["highschool", "university", "discovery"],
  },
  {
    id: "research",
    group: "create",
    icon: Microscope,
    name: { highschool: "Project research", university: "Research Assistant", discovery: "Go deeper" },
    short: { highschool: "Research", university: "Research", discovery: "Deeper" },
    promise: {
      highschool: "Find sources for a project, see what each one says, and draft with the evidence.",
      university: "Search, compare the evidence for each claim, and draft with citations you can check.",
      discovery: "Gather what different people say about a question, and weigh it.",
    },
    pattern: "An evidence desk: sources on the left, a claim-by-source matrix in the middle, a cited draft on the right.",
    role: "Finds sources, reads them for stance and drafts with citations. It flags disagreement; it does not average it away.",
    featured: ["university"],
  },
  {
    id: "questions",
    group: "create",
    icon: ListChecks,
    name: { highschool: "Question Generator", university: "Question Generator", discovery: "Ask it" },
    short: { highschool: "Questions", university: "Questions", discovery: "Ask it" },
    promise: {
      highschool: "Make exam-style questions on any topic, then keep the ones worth keeping.",
      university: "Generate questions from a paper, a lecture or your notes, and review every one.",
      discovery: "Turn anything you have read into questions to test yourself.",
    },
    pattern: "A bench: choose a source and the mix you want, then accept, edit or reject each candidate.",
    role: "Drafts questions with keys and rationales. Nothing enters a set until you accept it.",
    featured: ["highschool", "university", "discovery"],
  },
  {
    id: "assess",
    group: "prove",
    icon: ClipboardCheck,
    name: { highschool: "Practice and mocks", university: "Assessments", discovery: "Self-check" },
    short: { highschool: "Practice", university: "Assess", discovery: "Check" },
    promise: {
      highschool: "A timed mini mock that shows what to revise next.",
      university: "An assessment with AI-marked written answers you can challenge, criterion by criterion.",
      discovery: "Check what you understand, and get the reason behind every answer.",
    },
    pattern: "A quiet sitting room: one item at a time, confidence captured, then marking by rubric that you can appeal.",
    role: "Marks written answers against a rubric and explains itself. Every mark is a proposal.",
    featured: ["highschool", "university"],
  },
  {
    id: "knowledge",
    group: "connect",
    icon: Network,
    name: { highschool: "Skill map", university: "Knowledge Connections", discovery: "Constellation" },
    short: { highschool: "Map", university: "Map", discovery: "Stars" },
    promise: {
      highschool: "See what you know, what is due, and what to learn next.",
      university: "A map of concepts across your courses, with the bridges between them.",
      discovery: "A constellation of everything you have touched, and the gaps in it.",
    },
    pattern: "A map you can walk with the keyboard, with a detail panel and a list view that says the same thing.",
    role: "Finds your next step, the bridge between two ideas, and the gap you have not noticed.",
    featured: ["highschool", "university", "discovery"],
  },
];

export const capabilityById = (id: CapabilityId): Capability => CAPABILITIES.find((c) => c.id === id)!;

/** The route of a capability inside a division: "/university/pdf". */
export const capPath = (dest: DestId, cap: CapabilityId) => `/${dest}/${cap}`;

/** The capabilities a division features, in navigation order. */
export const featuredCaps = (dest: DestId): Capability[] => CAPABILITIES.filter((c) => c.featured.includes(dest));

/* ── Contexts ─────────────────────────────────────────────────────────────── */

export const CONTEXTS: Context[] = [
  { id: "hs-phy", dest: "highschool", kind: "exam", title: "Electromagnetic induction", code: "JAMB Physics", line: "JAMB · Physics", subject: "physics" },
  { id: "hs-bio", dest: "highschool", kind: "exam", title: "Cell biology", code: "WAEC Biology", line: "WAEC · Biology", subject: "bio" },
  { id: "hs-math", dest: "highschool", kind: "exam", title: "Differentiation", code: "JAMB Mathematics", line: "JAMB · Mathematics", subject: "math" },

  { id: "uni-phy204", dest: "university", kind: "course", title: "Electromagnetism", code: "PHY 204", line: "PHY 204 · Electromagnetism", subject: "physics" },
  { id: "uni-csc201", dest: "university", kind: "course", title: "Data structures", code: "CSC 201", line: "CSC 201 · Data structures", subject: "cs" },
  { id: "uni-chm102", dest: "university", kind: "course", title: "Chemical thermodynamics", code: "CHM 102", line: "CHM 102 · Thermodynamics", subject: "chem" },

  { id: "disc-sky", dest: "discovery", kind: "topic", title: "Why is the sky blue?", line: "Discovery · Light", subject: "physics" },
  { id: "disc-sound", dest: "discovery", kind: "topic", title: "How does a chord become a sound?", line: "Discovery · Sound", subject: "math" },
  { id: "disc-bridge", dest: "discovery", kind: "topic", title: "What holds a bridge up?", line: "Discovery · Structures", subject: "physics" },
];

export const contextById = (id: string): Context | undefined => CONTEXTS.find((c) => c.id === id);
export const contextsFor = (dest: DestId): Context[] => CONTEXTS.filter((c) => c.dest === dest);
