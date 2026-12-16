import { ArrowRight, CheckCircle2, Circle, Clock } from "lucide-react";
import { findTopicLesson, getTopic, topicMinutes } from "../../data/discovery";
import { Link, usePageTitle, useParams } from "../../lib/router";
import { useStore } from "../../lib/store";
import { plural } from "../../lib/utils";
import { DataStates, PageSkeleton } from "../../components/DataStates";
import { LessonReader } from "../../components/LessonReader";
import { useCrumb } from "../../components/shell/AppShell";
import { useAskTutor } from "../../components/tutor/useAskTutor";
import { Badge, Button, EmptyState, SectionHeader } from "../../components/ui";
import { TopicCard } from "./Home";

/* ── Discovery · Topic ───────────────────────────────────────────────────── */

export function Topic() {
  const { slug = "" } = useParams<{ slug: string }>();
  const topic = getTopic(slug);
  const { state } = useStore();
  const ask = useAskTutor();
  usePageTitle(topic ? topic.title : "Topic");
  useCrumb(topic ? topic.title : "Topic");

  if (!topic) {
    return (
      <EmptyState
        title="No such topic"
        description="The link may be old. The shelf has moved on."
        action={
          <Button to="/discovery/explore" variant="secondary">
            Explore topics
          </Button>
        }
      />
    );
  }

  const next = topic.lessons.find((l) => !state.completed.includes(l.id)) ?? topic.lessons[0];
  const doneCount = topic.lessons.filter((l) => state.completed.includes(l.id)).length;

  return (
    <div className="mx-auto max-w-measure">
      <header className="mb-8">
        <p className="eyebrow mb-2">
          {topic.field} · {topicMinutes(topic)} minutes · free
        </p>
        <h1 className="text-display-lg text-ink">{topic.title}</h1>
        <p className="mt-3 text-body-lg italic text-muted">“{topic.spark}”</p>
        <p className="mt-3 text-body text-muted">{topic.summary}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button to={`/discovery/topic/${topic.slug}/lesson/${next.id}`} iconRight={ArrowRight}>
            {doneCount === 0 ? "Start the first lesson" : doneCount === topic.lessons.length ? "Read again" : "Continue"}
          </Button>
          <Button variant="gold" onClick={() => ask("Explain this topic in plain words")}>
            Ask the Tutor
          </Button>
        </div>
      </header>

      <DataStates loading={<PageSkeleton rows={2} />}>
        <section aria-labelledby="lessons-title">
          <SectionHeader id="lessons-title" title="Lessons" description={`${doneCount} of ${topic.lessons.length} completed`} />
          <ol className="space-y-3">
            {topic.lessons.map((lesson, i) => {
              const done = state.completed.includes(lesson.id);
              return (
                <li key={lesson.id}>
                  <Link to={`/discovery/topic/${topic.slug}/lesson/${lesson.id}`} className="plate plate-interactive flex items-start gap-3 p-4 @tablet:p-5">
                    {done ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success-text" aria-label="Completed" />
                    ) : (
                      <Circle className="mt-0.5 h-5 w-5 shrink-0 text-subtle" aria-hidden />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="eyebrow block">Lesson {i + 1}</span>
                      <span className="mt-1 block text-title text-ink">{lesson.title}</span>
                      <span className="mt-1 block text-body-sm text-muted">{lesson.summary}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-caption text-subtle">
                      <Clock className="h-3.5 w-3.5" aria-hidden />
                      {lesson.minutes}m
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>

        {topic.related.length > 0 && (
          <section className="mt-10" aria-labelledby="related-title">
            <SectionHeader id="related-title" title="Related" description="Questions that lead on from this one." />
            <ul className="grid gap-4 @tablet:grid-cols-2">
              {topic.related.map((related) => {
                const other = getTopic(related);
                if (!other) return null;
                return (
                  <li key={related}>
                    <TopicCard slug={related} />
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <p className="mt-10 max-w-measure text-caption text-subtle">
          <Badge tone="success">Free</Badge> {plural(topic.lessons.length, "lesson")} · no sign-in required to read · your progress is remembered on this device.
        </p>
      </DataStates>
    </div>
  );
}

/* ── Discovery · Topic lesson ────────────────────────────────────────────── */

export function TopicLesson() {
  const { slug = "", id = "" } = useParams<{ slug: string; id: string }>();
  const found = findTopicLesson(id);
  const { state, toggle } = useStore();
  const topic = getTopic(slug);
  useCrumb(found ? found.topic.lessons[found.index].title : "Lesson");

  if (!topic || !found || found.topic.slug !== topic.slug) {
    return (
      <EmptyState
        title="That lesson is not in this topic"
        description="The link may be old. Open the topic to see what is there."
        action={
          <Button to={topic ? `/discovery/topic/${topic.slug}` : "/discovery/explore"} variant="secondary">
            {topic ? `Back to ${topic.title}` : "Explore topics"}
          </Button>
        }
      />
    );
  }

  const lesson = topic.lessons[found.index];
  const done = state.completed.includes(lesson.id);

  return (
    <LessonReader
      eyebrow={`${topic.field} · ${topic.title}`}
      lesson={lesson}
      siblings={topic.lessons}
      pathFor={(lessonId) => `/discovery/topic/${topic.slug}/lesson/${lessonId}`}
      backTo={`/discovery/topic/${topic.slug}`}
      backLabel={`Back to ${topic.title}`}
      done={done}
      onToggleDone={() => toggle("completed", lesson.id, done ? "Marked as not complete" : "Lesson completed")}
      tutorPrompts={["Explain this lesson in plain words", "Quiz me on this", "What should I learn next?"]}
      siblingLabel="topic"
    />
  );
}
