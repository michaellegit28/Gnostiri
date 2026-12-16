import { useState } from "react";
import { ArrowRight, BookOpen, Coffee, Flag, Flame, Timer, Users, Zap, type LucideIcon } from "lucide-react";
import type { PlanItem } from "../../data/types";
import { COURSES, GROUPS, WEEK_PLAN, courseSlug, findLesson } from "../../data/university";
import { USER } from "../../data/user";
import { Link, usePageTitle } from "../../lib/router";
import { useStore } from "../../lib/store";
import { addDays, cn, fmtShortDate, fmtWeekday, greeting, plural, startOfWeek } from "../../lib/utils";
import { useAskTutor } from "../../components/tutor/useAskTutor";
import { AvatarGroup, Badge, Button, EmptyState, Meridian, SectionHeader } from "../../components/ui";
import { DataStates, PageSkeleton } from "../../components/DataStates";

/* ── University · Today ────────────────────────────────────────────────────
   A day, not a dashboard of totals: what to do next, what the week holds and
   what is due. Everything on this page is one step away from doing it.        */

const KIND: Record<PlanItem["kind"], { icon: LucideIcon; label: string; tone: string }> = {
  lesson: { icon: BookOpen, label: "Lesson", tone: "text-accent-text" },
  practice: { icon: Zap, label: "Practice", tone: "text-accent-text" },
  group: { icon: Users, label: "Study group", tone: "text-muted" },
  deadline: { icon: Flag, label: "Deadline", tone: "text-warning-text" },
  hall: { icon: Timer, label: "Exam hall", tone: "text-gold-text" },
  rest: { icon: Coffee, label: "Rest", tone: "text-muted" },
};

export function Today() {
  usePageTitle("Today");
  const { state } = useStore();
  const ask = useAskTutor();
  const [selected, setSelected] = useState(() => (new Date().getDay() + 6) % 7);

  const monday = startOfWeek(new Date());
  const todayIndex = (new Date().getDay() + 6) % 7;
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const agenda = WEEK_PLAN[selected] ?? [];
  const minutes = agenda.reduce((n, item) => n + (item.minutes ?? 0), 0);

  const nextCourse = COURSES.find((c) => c.status === "due") ?? COURSES[0];
  const next = findLesson(nextCourse.nextLessonId);
  const deadlines = WEEK_PLAN.flatMap((items, day) =>
    items.filter((it) => it.kind === "deadline" || it.kind === "hall").map((it) => ({ ...it, date: days[day] })),
  );
  const groups = GROUPS.filter((g) => state.joined.includes(g.id));

  return (
    <div>
      <header className="mb-6 @tablet:mb-8">
        <p className="eyebrow mb-2">
          University · {USER.university.level} {USER.university.department} · Week {USER.university.week} of {USER.university.weeks}
        </p>
        <div className="flex flex-col gap-3 @tablet:flex-row @tablet:items-end @tablet:justify-between">
          <div className="min-w-0">
            <h1 className="text-display-lg text-ink">
              {greeting()}, {USER.first}
            </h1>
            <p className="mt-2 max-w-measure text-body text-muted">
              {plural(deadlines.length, "thing")} due this week: the {nextCourse.code} problem set on {fmtShortDate(deadlines[0]?.date ?? monday)} and the
              mock hall on {fmtShortDate(deadlines[1]?.date ?? monday)}.
            </p>
          </div>
          <Badge tone="gold" icon={Flame} className="self-start @tablet:self-auto">
            {USER.streak}-day streak
          </Badge>
        </div>
      </header>

      <DataStates
        loading={<PageSkeleton rows={3} />}
        empty={
          <EmptyState
            title="Nothing planned yet"
            description="Add a course or join a study group and your week will fill in here."
            action={
              <Button to="/university/courses" variant="secondary">
                Browse courses
              </Button>
            }
          />
        }
      >
        <div className="grid gap-8 @laptop:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-8">
            {next && (
              <section className="plate p-5 @tablet:p-6" aria-labelledby="next-title">
                <p className="eyebrow">
                  Next · {nextCourse.code} · {plural(next.lesson.minutes, "minute")}
                </p>
                <h2 id="next-title" className="mt-1.5 text-display-md text-ink">
                  {next.lesson.title}
                </h2>
                <p className="mt-2 max-w-measure text-body text-muted">{next.lesson.summary}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Button to={`/university/course/${courseSlug(nextCourse.code)}/lesson/${next.lesson.id}`} iconRight={ArrowRight}>
                    {state.completed.includes(next.lesson.id) ? "Review lesson" : "Continue lesson"}
                  </Button>
                  <Button variant="gold" onClick={() => ask("Quiz me on this")}>
                    Quiz me on this
                  </Button>
                </div>
              </section>
            )}

            <section aria-labelledby="week-title">
              <SectionHeader
                id="week-title"
                title="This week"
                description={selected === todayIndex ? "Today" : fmtShortDate(days[selected])}
                action={
                  minutes > 0 ? (
                    <span className="font-mono text-caption text-subtle">{plural(minutes, "minute")} planned</span>
                  ) : undefined
                }
              />
              <div role="tablist" aria-label="Days of the week" className="flex gap-2 overflow-x-auto pb-1">
                {days.map((day, i) => {
                  const active = i === selected;
                  const past = i < todayIndex;
                  return (
                    <button
                      key={day.toISOString()}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-controls="agenda"
                      id={`day-${i}`}
                      onClick={() => setSelected(i)}
                      className={cn(
                        "flex min-w-[4.75rem] flex-1 flex-col items-center gap-1 rounded-sm border px-3 py-2.5 transition-colors duration-fast",
                        active ? "border-accent bg-wash-selected" : "border-line bg-surface hover:border-line-strong",
                        past && !active && "opacity-60",
                      )}
                    >
                      <span className="text-caption text-muted">{fmtWeekday(day)}</span>
                      <span className="font-mono text-body font-medium text-ink">{day.getDate()}</span>
                      <span className="flex h-1.5 items-center gap-1" aria-hidden>
                        {WEEK_PLAN[i].map((item, j) => (
                          <span
                            key={j}
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              item.kind === "deadline" || item.kind === "hall" ? "bg-gold" : "bg-line-strong",
                            )}
                          />
                        ))}
                      </span>
                      <span className="sr-only">
                        {i === todayIndex ? "Today. " : ""}
                        {plural(WEEK_PLAN[i].length, "item")}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div id="agenda" role="tabpanel" aria-labelledby={`day-${selected}`} tabIndex={0} className="mt-4">
                <ul className="space-y-2">
                  {agenda.map((item) => {
                    const kind = KIND[item.kind];
                    const Icon = kind.icon;
                    const past = selected < todayIndex;
                    const body = (
                      <>
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-surface-2">
                          <Icon className={cn("h-5 w-5", kind.tone)} aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="eyebrow block">
                            {kind.label}
                            {item.minutes ? ` · ${item.minutes} min` : ""}
                          </span>
                          <span className="mt-0.5 block text-body font-medium text-ink">{item.title}</span>
                          <span className="mt-0.5 block text-body-sm text-muted">{item.meta}</span>
                        </span>
                        {past && <Badge tone="success">Done</Badge>}
                      </>
                    );
                    return (
                      <li key={item.title}>
                        {item.to ? (
                          <Link to={item.to} className="plate plate-interactive flex items-start gap-3 p-4">
                            {body}
                          </Link>
                        ) : (
                          <div className="plate flex items-start gap-3 p-4">{body}</div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </section>
          </div>

          <aside className="min-w-0 space-y-4">
            <section className="plate p-4" aria-labelledby="due-title">
              <h2 id="due-title" className="eyebrow mb-3">
                Due this week
              </h2>
              <ul className="space-y-3">
                {deadlines.map((item) => (
                  <li key={item.title}>
                    <Link to={item.to ?? "/university"} className="group block rounded-xs p-1 -m-1 transition-colors hover:bg-wash-hover">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-body-sm font-medium text-ink group-hover:underline">{item.title}</span>
                        <span className="shrink-0 font-mono text-[11px] text-gold-text">{fmtShortDate(item.date)}</span>
                      </span>
                      <span className="mt-0.5 block text-caption text-subtle">{item.meta}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <section className="plate p-4" aria-labelledby="courses-title">
              <div className="mb-3 flex items-center justify-between">
                <h2 id="courses-title" className="eyebrow">
                  Courses
                </h2>
                <Link to="/university/courses" className="text-caption text-link hover:underline">
                  All {COURSES.length}
                </Link>
              </div>
              <ul className="space-y-4">
                {COURSES.map((course) => (
                  <li key={course.code}>
                    <Link to={`/university/course/${courseSlug(course.code)}`} className="group block">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="text-body-sm font-medium text-ink group-hover:underline">{course.code}</span>
                        <span className="font-mono text-caption text-muted">{course.progress}%</span>
                      </span>
                      <span className="block truncate text-caption text-subtle">{course.title}</span>
                      <Meridian value={course.progress} color={`rgb(var(--subj-${course.subject}))`} size="sm" className="mt-2" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <section className="plate p-4" aria-labelledby="groups-title">
              <div className="mb-3 flex items-center justify-between">
                <h2 id="groups-title" className="eyebrow">
                  Study groups
                </h2>
                <Link to="/university/community" className="text-caption text-link hover:underline">
                  All
                </Link>
              </div>
              {groups.length === 0 ? (
                <p className="text-body-sm text-muted">You have not joined a group yet.</p>
              ) : (
                <ul className="space-y-3">
                  {groups.map((group) => (
                    <li key={group.id} className="flex items-start gap-3">
                      <AvatarGroup names={group.people} max={3} />
                      <div className="min-w-0">
                        <p className="truncate text-body-sm font-medium text-ink">{group.name}</p>
                        <p className="text-caption text-subtle">Next: {group.next}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      </DataStates>
    </div>
  );
}
