import { getTopic, TOPICS } from "../../data/discovery";
import { getLibraryItem } from "../../data/library";
import { getQuestions } from "../../data/questions";
import { findLesson, getCourse, courseSlug } from "../../data/university";
import type { Question } from "../../data/types";

/* ─────────────────────────────────────────────────────────────────────────────
   TUTOR CONTEXT
   The Tutor is one component. What it knows depends on where the student is:
   the route decides the context, and the context decides the opening prompts,
   the terms it can explain, the questions it can ask and the sources it cites.
   ──────────────────────────────────────────────────────────────────────────── */

export type TutorMode = "explain" | "quiz" | "socratic";

export type TutorContext = {
  /** Stable key for the conversation thread. */
  id: string;
  /** Where the student is, in words. */
  label: string;
  kind: "lesson" | "course" | "library" | "topic" | "destination" | "general";
  prompts: string[];
  terms: { term: string; def: string }[];
  questionIds: string[];
  summary?: string;
  example?: { title: string; steps: string[]; answer: string };
  /** Where "Open source" should go when there is a single obvious source. */
  source?: { label: string; to: string };
};

const general = (label = "Gnostiri"): TutorContext => ({
  id: "general",
  label,
  kind: "general",
  prompts: ["What can you help me with?", "Recommend where I should start", "Quiz me on something"],
  terms: [],
  questionIds: [],
});

function lessonContext(courseCode: string, lessonId: string): TutorContext | null {
  const found = findLesson(lessonId);
  if (!found || found.course.code !== courseCode.toUpperCase().replace(/-/g, " ")) return null;
  const { course, lesson } = found;
  const example = lesson.body.find((b) => b.t === "example");
  return {
    id: `lesson:${lesson.id}`,
    label: `${course.code} · ${lesson.title}`,
    kind: "lesson",
    prompts: [
      "Explain this lesson in plain words",
      "Quiz me on this",
      "Give me a worked example",
      "What should I revise next?",
    ],
    terms: lesson.keyTerms,
    questionIds: lesson.check,
    summary: lesson.summary,
    example: example && example.t === "example" ? { title: example.title, steps: example.steps, answer: example.answer } : undefined,
    source: { label: "Open the lesson", to: `/university/course/${courseSlug(course.code)}/lesson/${lesson.id}` },
  };
}

function courseContext(code: string): TutorContext | null {
  const course = getCourse(code);
  if (!course) return null;
  return {
    id: `course:${course.code}`,
    label: `${course.code} · ${course.title}`,
    kind: "course",
    prompts: ["What should I study next?", "Quiz me on this course", "Explain the hardest topic here"],
    terms: course.lessons.flatMap((l) => l.keyTerms).slice(0, 8),
    questionIds: course.lessons.flatMap((l) => l.check),
    source: { label: "Open the course", to: `/university/course/${courseSlug(course.code)}` },
  };
}

function topicContext(slug: string, lessonId?: string): TutorContext | null {
  const topic = getTopic(slug);
  if (!topic) return null;
  const lesson = lessonId ? topic.lessons.find((l) => l.id === lessonId) : undefined;
  if (lesson) {
    const example = lesson.body.find((b) => b.t === "example");
    return {
      id: `lesson:${lesson.id}`,
      label: `${topic.title} · ${lesson.title}`,
      kind: "lesson",
      prompts: ["Explain this lesson in plain words", "Quiz me on this", "Give me a worked example", "What should I learn next?"],
      terms: lesson.keyTerms,
      questionIds: lesson.check,
      summary: lesson.summary,
      example: example && example.t === "example" ? { title: example.title, steps: example.steps, answer: example.answer } : undefined,
      source: { label: "Open the lesson", to: `/discovery/topic/${topic.slug}/lesson/${lesson.id}` },
    };
  }
  return {
    id: `topic:${topic.slug}`,
    label: topic.title,
    kind: "topic",
    prompts: ["Explain this topic in plain words", "Quiz me on this topic", "What should I learn next?"],
    terms: topic.lessons.flatMap((l) => l.keyTerms).slice(0, 6),
    questionIds: topic.lessons.flatMap((l) => l.check),
    summary: topic.summary,
    source: { label: "Open the topic", to: `/discovery/topic/${topic.slug}` },
  };
}

function libraryContext(id: string): TutorContext | null {
  const item = getLibraryItem(id);
  if (!item) return null;
  return {
    id: `library:${item.id}`,
    label: item.title,
    kind: "library",
    prompts: ["Summarise this text", "Explain the key idea", "Quiz me on this"],
    terms: [],
    questionIds: [],
    summary: item.blurb,
  };
}

const destinationContext = (id: string, label: string, prompts: string[], questionIds: string[] = []): TutorContext => ({
  id: `dest:${id}`,
  label,
  kind: "destination",
  prompts,
  terms: [],
  questionIds,
});

export function tutorContextFor(path: string): TutorContext {
  const parts = path.split("/").filter(Boolean);

  if (parts[0] === "university") {
    if (parts[1] === "course" && parts[2]) {
      if (parts[3] === "lesson" && parts[4]) return lessonContext(parts[2], parts[4]) ?? general();
      return courseContext(parts[2]) ?? general();
    }
    if (parts[1] === "library" && parts[2]) return libraryContext(parts[2]) ?? general();
    if (parts[1] === "community")
      return destinationContext("uni-community", "Study groups", ["What should our group cover next?", "Draft a question for the group"]);
    if (parts[1] === "hall")
      return destinationContext("uni-hall", "Exam Hall", ["How should I revise for the mock hall?", "Quiz me on thermodynamics"], ["phy-q2", "phy-q5", "csc-q1"]);
    if (parts[1] === "courses")
      return destinationContext("uni-courses", "Your courses", ["What should I study next?", "Which course am I furthest behind in?"]);
    return destinationContext(
      "uni-today",
      "Your week",
      ["What should I do first today?", "Help me plan my week", "Quiz me on PHY 204"],
      ["phy-q2", "csc-q1", "mth-q2"],
    );
  }

  if (parts[0] === "highschool") {
    if (parts[1] === "practice")
      return destinationContext("hs-practice", "Practice", ["Explain the question I just missed", "Quiz me on Physics", "Give me a tip for motion questions"], ["hs-p1", "hs-p3", "hs-p5"]);
    if (parts[1] === "mock")
      return destinationContext("hs-mock", "Mock exam", ["How do I manage time in the exam?", "Which topics come up most?"], ["hs-c2", "hs-b3", "hs-m4"]);
    if (parts[1] === "league")
      return destinationContext("hs-league", "League", ["How do I move up a tier?", "What should I practise for the Speed Cup?"], ["hs-p1", "hs-c4"]);
    if (parts[1] === "library")
      return destinationContext("hs-library", "Past questions", ["Which topics come up most in JAMB Physics?", "Explain this solution"], ["hs-p4", "hs-c3"]);
    return destinationContext(
      "hs-home",
      "JAMB preparation",
      ["How do I improve my weakest subject?", "Quiz me on Physics", "Explain today's question"],
      ["hs-p1", "hs-c2", "hs-b1", "hs-e1", "hs-m1"],
    );
  }

  if (parts[0] === "discovery") {
    if (parts[1] === "topic" && parts[2]) return topicContext(parts[2], parts[3] === "lesson" ? parts[4] : undefined) ?? general();
    if (parts[1] === "explore")
      return destinationContext("disc-explore", "Explore", ["Suggest a topic for me", "What is the difference between a topic and a path?"], TOPICS.flatMap((t) => t.lessons.flatMap((l) => l.check)).slice(0, 6));
    if (parts[1] === "paths")
      return destinationContext("disc-paths", "Paths", ["Which path suits me?", "How long does a path take?"], TOPICS.flatMap((t) => t.lessons.flatMap((l) => l.check)).slice(0, 6));
    if (parts[1] === "library" && parts[2]) return libraryContext(parts[2]) ?? general();
    if (parts[1] === "library")
      return destinationContext("disc-library", "Open library", ["Recommend an open book", "Explain entropy from University Physics"], ["d-sky-1", "d-photo-1"]);
    return destinationContext(
      "disc-home",
      "Discovery",
      ["Suggest something to learn next", "Explain why the sky is blue", "Ask me a question about any topic"],
      TOPICS.flatMap((t) => t.lessons.flatMap((l) => l.check)).slice(0, 8),
    );
  }

  return general();
}

/** Every question the Tutor may ask in a context, in a stable order. */
export function contextQuestions(ctx: TutorContext): Question[] {
  return getQuestions(ctx.questionIds);
}

