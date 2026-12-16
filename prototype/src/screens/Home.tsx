import { ArrowRight } from "lucide-react";
import { TOPICS } from "../data/discovery";
import { SPRINT } from "../data/highschool";
import { USER } from "../data/user";
import { COURSES, courseSlug, findLesson } from "../data/university";
import { Link, usePageTitle } from "../lib/router";
import { useStore } from "../lib/store";
import { greeting } from "../lib/utils";
import { DESTINATIONS, type Destination } from "../components/shell/nav";
import { Button } from "../components/ui";

/* ── Home ──────────────────────────────────────────────────────────────────
   Three destinations, three promises, and one thing to continue in each.
   This page exists only to choose; every tool lives inside its destination.  */

export function Home() {
  usePageTitle("Home");
  const { state } = useStore();

  const nextCourse = COURSES.find((c) => c.status === "due") ?? COURSES[0];
  const nextLesson = findLesson(nextCourse.nextLessonId);
  const discoveryNext =
    TOPICS.flatMap((t) => t.lessons.map((l) => ({ topic: t, lesson: l }))).find((x) => !state.completed.includes(x.lesson.id)) ??
    { topic: TOPICS[0], lesson: TOPICS[0].lessons[0] };

  const nextStep = (d: Destination): { label: string; to: string } => {
    if (d.id === "university" && nextLesson) {
      return {
        label: `${nextCourse.code} · ${nextLesson.lesson.title}`,
        to: `/university/course/${courseSlug(nextCourse.code)}/lesson/${nextLesson.lesson.id}`,
      };
    }
    if (d.id === "highschool") {
      return { label: `Today’s sprint · ${SPRINT.questions} questions`, to: "/highschool/practice?mode=sprint" };
    }
    return {
      label: `${discoveryNext.topic.title} · ${discoveryNext.lesson.title}`,
      to: `/discovery/topic/${discoveryNext.topic.slug}/lesson/${discoveryNext.lesson.id}`,
    };
  };

  return (
    <div>
      <header className="mb-8">
        <p className="eyebrow mb-2">Gnostiri</p>
        <h1 className="text-display-xl text-ink">
          {greeting()}, {USER.first}
        </h1>
        <p className="mt-3 max-w-measure text-body-lg text-muted">
          Three places to learn. Each has its own tools, and none of them is repeated in the others.
        </p>
      </header>

      <ul className="grid gap-4 @laptop:grid-cols-3">
        {DESTINATIONS.map((d) => {
          const step = nextStep(d);
          return (
            <li key={d.id}>
              <article className="plate flex h-full flex-col p-5 @tablet:p-6">
                <div className="flex items-center gap-3">
                  <span
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-sm"
                    style={{ background: `rgb(var(${d.token}) / 0.16)`, color: `rgb(var(${d.token}))` }}
                  >
                    <d.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-title text-ink">{d.name}</h2>
                    <p className="font-mono text-[11px] text-subtle">{d.status()}</p>
                  </div>
                </div>
                <p className="mt-4 text-body text-muted">{d.promise}</p>
                <ul className="mt-4 space-y-1.5 text-body-sm text-muted">
                  {d.highlights.map((h) => (
                    <li key={h} className="flex gap-2">
                      <span className="text-subtle" aria-hidden>
                        ·
                      </span>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-5">
                  <p className="eyebrow mb-1.5">Continue</p>
                  <Link to={step.to} className="group flex min-h-[2.9em] items-start gap-2 text-body-sm font-medium text-ink hover:underline">
                    <span className="min-w-0 flex-1">{step.label}</span>
                    <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-muted transition-transform duration-fast group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                  <Button to={d.home} variant="secondary" size="sm" block className="mt-4">
                    Open {d.name}
                  </Button>
                </div>
              </article>
            </li>
          );
        })}
      </ul>

      <p className="mt-8 max-w-measure text-caption text-subtle">
        One account, three lanes. Your High School profile and your University profile keep their own progress, and Discovery is open to everyone.
      </p>
    </div>
  );
}
