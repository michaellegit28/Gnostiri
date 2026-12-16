import { useMemo, useState } from "react";
import { SearchX } from "lucide-react";
import type { Field } from "../../data/types";
import { FIELDS, TOPICS, topicMinutes } from "../../data/discovery";
import { usePageTitle } from "../../lib/router";
import { cn, plural } from "../../lib/utils";
import { SearchField, Segmented } from "../../components/controls";
import { DataStates, PageSkeleton } from "../../components/DataStates";
import { EmptyState } from "../../components/ui";
import { TopicCard } from "./Home";

/* ── Discovery · Explore ─────────────────────────────────────────────────── */

export function Explore() {
  usePageTitle("Explore");
  const [query, setQuery] = useState("");
  const [field, setField] = useState<"all" | Field>("all");
  const [sort, setSort] = useState<"short" | "az">("short");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = TOPICS.filter((t) => {
      if (field !== "all" && t.field !== field) return false;
      if (q && !`${t.title} ${t.summary} ${t.spark} ${t.field}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return [...list].sort((a, b) => (sort === "short" ? topicMinutes(a) - topicMinutes(b) : a.title.localeCompare(b.title)));
  }, [query, field, sort]);

  return (
    <div>
      <header className="mb-6 @tablet:mb-8">
        <p className="eyebrow mb-2">Discovery · {TOPICS.length} topics</p>
        <h1 className="text-display-lg text-ink">Explore</h1>
        <p className="mt-2 max-w-measure text-body text-muted">
          Every topic is two short lessons and a question to check that it landed. Start anywhere; nothing assumes anything.
        </p>
      </header>

      <DataStates loading={<PageSkeleton rows={3} />}>
        <div className="mb-6 space-y-4">
          <SearchField value={query} onChange={setQuery} placeholder="Search topics" label="Search topics" />
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Field">
            <button
              type="button"
              aria-pressed={field === "all"}
              onClick={() => setField("all")}
              className={cn(
                "min-h-[36px] shrink-0 rounded-full border px-3 text-body-sm transition-colors duration-fast",
                field === "all" ? "border-accent bg-wash-selected font-medium text-ink" : "border-line text-muted hover:border-line-strong hover:text-ink",
              )}
            >
              All fields
            </button>
            {FIELDS.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={field === f}
                onClick={() => setField(f)}
                className={cn(
                  "min-h-[36px] shrink-0 rounded-full border px-3 text-body-sm transition-colors duration-fast",
                  field === f ? "border-accent bg-wash-selected font-medium text-ink" : "border-line text-muted hover:border-line-strong hover:text-ink",
                )}
              >
                {f}
              </button>
            ))}
          </div>
          <Segmented
            label="Sort topics"
            value={sort}
            onChange={setSort}
            items={[
              { value: "short", label: "Shortest first" },
              { value: "az", label: "A to Z" },
            ]}
          />
        </div>

        <p className="mb-3 text-caption text-subtle" aria-live="polite">
          {plural(results.length, "topic")}
        </p>

        {results.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No topics match"
            description="Try a different field, or clear the search."
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setField("all");
                }}
                className="text-body-sm text-link hover:underline"
              >
                Clear filters
              </button>
            }
          />
        ) : (
          <ul className="grid gap-4 @tablet:grid-cols-2 @desktop:grid-cols-3">
            {results.map((topic) => (
              <li key={topic.slug}>
                <TopicCard slug={topic.slug} />
              </li>
            ))}
          </ul>
        )}
      </DataStates>
    </div>
  );
}
