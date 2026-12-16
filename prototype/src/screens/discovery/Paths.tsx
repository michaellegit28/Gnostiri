import { ArrowRight, CheckCircle2, Circle, Route } from "lucide-react";
import { PATHS, getTopic, topicMinutes } from "../../data/discovery";
import { Link, usePageTitle } from "../../lib/router";
import { useStore } from "../../lib/store";
import { cn } from "../../lib/utils";
import { DataStates, PageSkeleton } from "../../components/DataStates";
import { Badge, Button, EmptyState } from "../../components/ui";

/* ── Discovery · Paths ───────────────────────────────────────────────────── */

export function Paths() {
  usePageTitle("Paths");
  const { state } = useStore();

  return (
    <div className="mx-auto max-w-measure">
      <header className="mb-6 @tablet:mb-8">
        <p className="eyebrow mb-2">Discovery · {PATHS.length} paths</p>
        <h1 className="text-display-lg text-ink">Paths</h1>
        <p className="mt-2 max-w-measure text-body text-muted">
          A path is two or more topics in an order that builds: the second question makes more sense once the first has been answered.
          Take one in order, or dip into a single topic.
        </p>
      </header>

      <DataStates
        loading={<PageSkeleton rows={3} />}
        empty={
          <EmptyState
            icon={Route}
            title="No paths yet"
            description="Paths appear here as topics are linked into sequences."
            action={
              <Button to="/discovery/explore" variant="secondary">
                Explore topics
              </Button>
            }
          />
        }
      >
        <ul className="space-y-4">
          {PATHS.map((path) => {
            const topics = path.topics.map(getTopic).filter((t) => t !== undefined);
            const minutes = topics.reduce((n, t) => n + topicMinutes(t), 0);
            const lessons = topics.flatMap((t) => t.lessons);
            const done = lessons.filter((l) => state.completed.includes(l.id)).length;
            const firstOpen = topics.find((t) => t.lessons.some((l) => !state.completed.includes(l.id))) ?? topics[0];
            return (
              <li key={path.id}>
                <article className="plate p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="eyebrow">
                        {path.level} · {minutes} minutes
                      </p>
                      <h2 className="mt-1 text-title text-ink">{path.title}</h2>
                    </div>
                    <Badge tone={done === lessons.length ? "success" : "neutral"}>
                      {done} of {lessons.length} lessons
                    </Badge>
                  </div>
                  <p className="mt-2 text-body text-muted">{path.promise}</p>

                  <ol className="mt-4 space-y-2">
                    {topics.map((topic, i) => {
                      const complete = topic.lessons.every((l) => state.completed.includes(l.id));
                      return (
                        <li key={topic.slug}>
                          <Link
                            to={`/discovery/topic/${topic.slug}`}
                            className="flex items-center gap-3 rounded-sm border border-line bg-surface-2 px-3 py-2.5 transition-colors duration-fast hover:border-line-strong"
                          >
                            <span className="font-mono text-caption text-subtle">{i + 1}</span>
                            {complete ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-success-text" aria-label="Completed" />
                            ) : (
                              <Circle className={cn("h-4 w-4 shrink-0 text-subtle")} aria-hidden />
                            )}
                            <span className="min-w-0 flex-1 text-body-sm text-ink">{topic.title}</span>
                            <span className="shrink-0 text-caption text-subtle">{topic.field}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ol>

                  <Button to={`/discovery/topic/${firstOpen.slug}`} className="mt-4" size="sm" iconRight={ArrowRight}>
                    {done === 0 ? "Start the path" : done === lessons.length ? "Walk it again" : "Continue the path"}
                  </Button>
                </article>
              </li>
            );
          })}
        </ul>
      </DataStates>
    </div>
  );
}
