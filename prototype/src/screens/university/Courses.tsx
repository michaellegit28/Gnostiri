import { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { CourseStatus } from "../../data/types";
import { COURSES, courseSlug, findLesson } from "../../data/university";
import { Link, usePageTitle } from "../../lib/router";
import { useStore } from "../../lib/store";
import { cn, plural } from "../../lib/utils";
import { DataStates, PageSkeleton } from "../../components/DataStates";
import { Badge, Button, EmptyState, Meridian, type Tone } from "../../components/ui";

/* ── University · Courses ────────────────────────────────────────────────── */

const STATUS: Record<CourseStatus, { label: string; tone: Tone }> = {
  "on-track": { label: "On track", tone: "success" },
  due: { label: "Due soon", tone: "warning" },
  behind: { label: "Behind", tone: "danger" },
};

const FILTERS: { value: "all" | CourseStatus; label: string }[] = [
  { value: "all", label: "All courses" },
  { value: "due", label: "Due soon" },
  { value: "behind", label: "Behind" },
  { value: "on-track", label: "On track" },
];

export function Courses() {
  usePageTitle("Courses");
  const { state } = useStore();
  const [filter, setFilter] = useState<"all" | CourseStatus>("all");
  const list = COURSES.filter((c) => filter === "all" || c.status === filter);

  return (
    <div>
      <header className="mb-6 @tablet:mb-8">
        <p className="eyebrow mb-2">University · {COURSES.length} courses this semester</p>
        <h1 className="text-display-lg text-ink">Courses</h1>
        <p className="mt-2 max-w-measure text-body text-muted">
          Each course holds its lessons, practice questions, library texts, study groups and exam halls. Nothing lives anywhere else.
        </p>
      </header>

      <DataStates
        loading={<PageSkeleton rows={4} />}
        empty={
          <EmptyState
            title="No courses yet"
            description="Courses appear here when you register for them. Your department sets the list."
            action={
              <Button to="/university" variant="secondary">
                Back to Today
              </Button>
            }
          />
        }
      >
        <div className="mb-5 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by status">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={cn(
                "min-h-[36px] shrink-0 rounded-full border px-3 text-body-sm transition-colors duration-fast",
                filter === f.value
                  ? "border-accent bg-wash-selected font-medium text-ink"
                  : "border-line text-muted hover:border-line-strong hover:text-ink",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <ul className="space-y-4">
          {list.map((course) => {
            const next = findLesson(course.nextLessonId);
            const done = course.lessons.filter((l) => state.completed.includes(l.id)).length;
            const status = STATUS[course.status];
            return (
              <li key={course.code}>
                <article className="plate p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="eyebrow">
                        {course.code} · {plural(course.units, "unit")} · {course.lecturer}
                      </p>
                      <h2 className="mt-1 text-title text-ink">
                        <Link to={`/university/course/${courseSlug(course.code)}`} className="hover:underline">
                          {course.title}
                        </Link>
                      </h2>
                    </div>
                    <Badge tone={status.tone}>{course.dueLabel ?? status.label}</Badge>
                  </div>

                  <Meridian
                    value={course.progress}
                    color={`rgb(var(--subj-${course.subject}))`}
                    label={`${course.title}: ${course.progress}% complete`}
                    className="mt-4"
                  />
                  <p className="mt-2 text-caption text-muted">
                    {done} of {course.lessons.length} lessons completed in this prototype
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                    {next ? (
                      <p className="min-w-0 text-body-sm text-muted">
                        Next:{" "}
                        <Link
                          to={`/university/course/${courseSlug(course.code)}/lesson/${next.lesson.id}`}
                          className="text-ink hover:underline"
                        >
                          {next.lesson.title}
                        </Link>{" "}
                        · {next.lesson.minutes} min
                      </p>
                    ) : (
                      <span />
                    )}
                    <Button to={`/university/course/${courseSlug(course.code)}`} variant="secondary" size="sm" iconRight={ArrowRight}>
                      Open course
                    </Button>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </DataStates>
    </div>
  );
}
