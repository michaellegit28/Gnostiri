import { ArrowRight, BookOpen, CheckCircle2, Clock, Route } from "lucide-react";
import { PATHS, TOPICS, getTopic, topicMinutes } from "../../data/discovery";
import { libraryByCollection } from "../../data/library";
import { USER } from "../../data/user";
import { Link, usePageTitle } from "../../lib/router";
import { useStore } from "../../lib/store";
import { cn, plural } from "../../lib/utils";
import { DataStates, PageSkeleton } from "../../components/DataStates";
import { useAskTutor } from "../../components/tutor/useAskTutor";
import { Badge, Button, EmptyState, SectionHeader } from "../../components/ui";

/* ── Discovery · Home ──────────────────────────────────────────────────────
   Editorial, not analytical: one question to start with, then the shelf.
   Nothing here counts or ranks; the only measure is how much is finished.  */

export function TopicCard({ slug, className }: { slug: string; className?: string }) {
  const { state } = useStore();
  const topic = getTopic(slug);
  if (!topic) return null;
  const done = topic.lessons.filter((l) => state.completed.includes(l.id)).length;
  const complete = done === topic.lessons.length;
  return (
    <Link to={`/discovery/topic/${topic.slug}`} className={cn("plate plate-interactive flex h-full flex-col p-4", className)}>
      <span className="eyebrow">{topic.field}</span>
      <span className="mt-1.5 text-title text-ink">{topic.title}</span>
      <span className="mt-1.5 line-clamp-3 text-body-sm text-muted">{topic.summary}</span>
      <span className="mt-auto flex items-center gap-3 pt-4 text-caption text-subtle">
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" aria-hidden />
          {topicMinutes(topic)} min
        </span>
        <span>
          {done} of {topic.lessons.length} lessons
        </span>
        {complete && <CheckCircle2 className="h-4 w-4 text-success-text" aria-label="Completed" />}
      </span>
    </Link>
  );
}

export function DiscoveryHome() {
  usePageTitle("Discovery");
  const { state } = useStore();
  const ask = useAskTutor();

  const inProgress = TOPICS.find((t) => {
    const done = t.lessons.filter((l) => state.completed.includes(l.id)).length;
    return done > 0 && done < t.lessons.length;
  });
  const featured = inProgress ?? TOPICS.find((t) => !t.lessons.some((l) => state.completed.includes(l.id))) ?? TOPICS[0];
  const nextLesson = featured.lessons.find((l) => !state.completed.includes(l.id)) ?? featured.lessons[0];
  const books = libraryByCollection("discovery").slice(0, 3);

  return (
    <div>
      <header className="mb-6 @tablet:mb-8">
        <p className="eyebrow mb-2">Discovery · Free for everyone, for ever</p>
        <h1 className="text-display-lg text-ink">One question at a time</h1>
        <p className="mt-2 max-w-measure text-body text-muted">
          Short lessons built around a single question, with an open library behind them. No fees, no deadlines and no account needed to read.
          You have been a member since {USER.discovery.memberSince}.
        </p>
      </header>

      <DataStates
        loading={<PageSkeleton rows={3} />}
        empty={
          <EmptyState
            icon={BookOpen}
            title="The shelf is empty"
            description="Topics and open books appear here as they are published."
          />
        }
      >
        <section className="plate mb-10 p-5 @tablet:p-7" aria-labelledby="featured-title">
          <p className="eyebrow">
            {inProgress ? "Continue" : "Start here"} · {featured.field}
          </p>
          <h2 id="featured-title" className="mt-2 text-display-md text-ink">
            {featured.title}
          </h2>
          <p className="mt-3 max-w-measure text-body-lg italic text-muted">“{featured.spark}”</p>
          <p className="mt-3 max-w-measure text-body text-muted">{featured.summary}</p>
          <ol className="mt-5 max-w-measure space-y-2">
            {featured.lessons.map((lesson, i) => {
              const done = state.completed.includes(lesson.id);
              return (
                <li key={lesson.id}>
                  <Link
                    to={`/discovery/topic/${featured.slug}/lesson/${lesson.id}`}
                    className="flex items-center gap-3 rounded-sm border border-line bg-surface-2 px-3 py-2.5 text-body-sm transition-colors duration-fast hover:border-line-strong"
                  >
                    <span className="font-mono text-caption text-subtle">{i + 1}</span>
                    <span className="min-w-0 flex-1 text-ink">{lesson.title}</span>
                    <span className="shrink-0 text-caption text-subtle">{lesson.minutes} min</span>
                    {done && <CheckCircle2 className="h-4 w-4 shrink-0 text-success-text" aria-label="Completed" />}
                  </Link>
                </li>
              );
            })}
          </ol>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button to={`/discovery/topic/${featured.slug}/lesson/${nextLesson.id}`} iconRight={ArrowRight}>
              {inProgress ? "Continue lesson" : "Start lesson"}
            </Button>
            <Button variant="gold" onClick={() => ask("Explain this topic in plain words")}>
              Ask the Tutor
            </Button>
          </div>
        </section>

        <section className="mb-10" aria-labelledby="topics-title">
          <SectionHeader
            id="topics-title"
            title="Topics"
            description="Each topic answers one question in two short lessons."
            action={
              <Link to="/discovery/explore" className="text-body-sm text-link hover:underline">
                Explore all {TOPICS.length}
              </Link>
            }
          />
          <ul className="grid gap-4 @tablet:grid-cols-2 @desktop:grid-cols-4">
            {TOPICS.map((topic) => (
              <li key={topic.slug}>
                <TopicCard slug={topic.slug} />
              </li>
            ))}
          </ul>
        </section>

        <section className="mb-10" aria-labelledby="paths-title">
          <SectionHeader
            id="paths-title"
            title="Paths"
            description="Topics in a deliberate order, for when you want more than one answer."
            action={
              <Link to="/discovery/paths" className="text-body-sm text-link hover:underline">
                All paths
              </Link>
            }
          />
          <ul className="grid gap-4 @tablet:grid-cols-2 @desktop:grid-cols-3">
            {PATHS.slice(0, 3).map((path) => (
              <li key={path.id}>
                <Link to="/discovery/paths" className="plate plate-interactive flex h-full flex-col p-4">
                  <span className="flex items-center gap-2">
                    <Route className="h-4 w-4 text-accent-text" aria-hidden />
                    <span className="eyebrow">{path.level}</span>
                  </span>
                  <span className="mt-1.5 text-title text-ink">{path.title}</span>
                  <span className="mt-1.5 text-body-sm text-muted">{path.promise}</span>
                  <span className="mt-auto pt-4 text-caption text-subtle">{plural(path.topics.length, "topic")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="library-title">
          <SectionHeader
            id="library-title"
            title="Open library"
            description="Books that are free to read, in full, because their authors or publishers made them so."
            action={
              <Link to="/discovery/library" className="text-body-sm text-link hover:underline">
                Open the library
              </Link>
            }
          />
          <ul className="grid gap-4 @tablet:grid-cols-3">
            {books.map((book) => (
              <li key={book.id}>
                <Link to={`/discovery/library/${book.id}`} className="plate plate-interactive flex h-full flex-col p-4">
                  <span className="eyebrow">{book.author}</span>
                  <span className="mt-1.5 text-title text-ink">{book.title}</span>
                  <span className="mt-1.5 text-body-sm text-muted">{book.blurb}</span>
                  <span className="mt-auto pt-4">
                    <Badge tone="success">{book.license}</Badge>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </DataStates>
    </div>
  );
}
