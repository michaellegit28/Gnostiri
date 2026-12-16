import { Lock } from "lucide-react";
import { FORMAT_LABEL, getLibraryItem } from "../../data/library";
import { courseSlug, findLesson, getCourse } from "../../data/university";
import { Link, useParams } from "../../lib/router";
import { useStore } from "../../lib/store";
import { LessonReader } from "../../components/LessonReader";
import { useCrumb } from "../../components/shell/AppShell";
import { Badge, Button, EmptyState } from "../../components/ui";

/* ── University · Lesson ─────────────────────────────────────────────────── */

export function Lesson() {
  const { code = "", id = "" } = useParams<{ code: string; id: string }>();
  const course = getCourse(code);
  const found = findLesson(id);
  const { state, toggle } = useStore();
  useCrumb(found ? found.lesson.title : "Lesson");

  if (!course || !found || found.course.code !== course.code) {
    return (
      <EmptyState
        title="That lesson is not in this course"
        description="The link may be old. Open the course to see what is available."
        action={
          <Button to={course ? `/university/course/${courseSlug(course.code)}` : "/university/courses"} variant="secondary">
            {course ? `Back to ${course.code}` : "All courses"}
          </Button>
        }
      />
    );
  }

  const base = `/university/course/${courseSlug(course.code)}`;
  const done = state.completed.includes(found.lesson.id);
  const resources = course.resources.map((rid) => getLibraryItem(rid)).filter((item) => item !== undefined);

  return (
    <LessonReader
      eyebrow={`${course.code} · ${course.title}`}
      lesson={found.lesson}
      siblings={course.lessons}
      pathFor={(lessonId) => `${base}/lesson/${lessonId}`}
      backTo={base}
      backLabel={`Back to ${course.code}`}
      done={done}
      onToggleDone={() => toggle("completed", found.lesson.id, done ? "Marked as not complete" : "Lesson completed")}
      tutorPrompts={["Explain this lesson in plain words", "Quiz me on this", "Give me a worked example"]}
      aside={
        resources.length > 0 ? (
          <section className="plate p-4" aria-labelledby="lesson-resources">
            <h2 id="lesson-resources" className="eyebrow mb-3">
              Course library
            </h2>
            <ul className="space-y-2">
              {resources.map((item) =>
                item ? (
                  <li key={item.id}>
                    <Link
                      to={`/university/library/${item.id}`}
                      className="block rounded-xs px-2 py-2 text-body-sm text-muted transition-colors hover:bg-wash-hover hover:text-ink"
                    >
                      <span className="flex items-start justify-between gap-2">
                        <span className="font-medium text-ink">{item.title}</span>
                        {item.open ? null : <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-subtle" aria-label="Licensed" />}
                      </span>
                      <span className="text-caption text-subtle">
                        {FORMAT_LABEL[item.format]} · {item.length}
                      </span>
                    </Link>
                  </li>
                ) : null,
              )}
            </ul>
            <Badge className="mt-2" tone="neutral">
              {resources.filter((r) => r?.open).length} of {resources.length} open
            </Badge>
          </section>
        ) : undefined
      }
    />
  );
}
