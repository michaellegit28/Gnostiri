import { useMemo, useState } from "react";
import { Bookmark, SearchX } from "lucide-react";
import { SUBJECT_NAME } from "../data/highschool";
import { FORMAT_LABEL, libraryByCollection } from "../data/library";
import type { DestId, LibraryFormat, LibraryItem } from "../data/types";
import { announce } from "../lib/a11y";
import { Link } from "../lib/router";
import { useStore } from "../lib/store";
import { cn, plural } from "../lib/utils";
import { SearchField, Switch } from "./controls";
import { DataStates, PageSkeleton } from "./DataStates";
import { Badge, EmptyState, IconButton } from "./ui";

/* ─────────────────────────────────────────────────────────────────────────────
   LIBRARY
   One catalogue component, three collections. High School past questions,
   the University course library and the Discovery open library are the same
   shelf with a different collection and facet (course or subject).
   ──────────────────────────────────────────────────────────────────────────── */

export function LibraryView({
  collection,
  title,
  description,
}: {
  collection: DestId;
  title: string;
  description: string;
}) {
  const { state, toggle } = useStore();
  const [query, setQuery] = useState("");
  const [format, setFormat] = useState<"all" | LibraryFormat>("all");
  const [facet, setFacet] = useState("all");
  const [openOnly, setOpenOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);

  const items = useMemo(() => libraryByCollection(collection), [collection]);
  const basePath = `/${collection}/library`;

  const formats = useMemo(() => Array.from(new Set(items.map((i) => i.format))), [items]);
  const facets = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      const value = collection === "university" ? item.course : item.subject ? SUBJECT_NAME[item.subject] : undefined;
      if (value) set.add(value);
    }
    return Array.from(set).sort();
  }, [items, collection]);
  const facetLabel = collection === "university" ? "Course" : "Subject";

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (format !== "all" && item.format !== format) return false;
      const value = collection === "university" ? item.course : item.subject ? SUBJECT_NAME[item.subject] : undefined;
      if (facet !== "all" && value !== facet) return false;
      if (openOnly && !item.open) return false;
      if (savedOnly && !state.saved.includes(item.id)) return false;
      if (q && !`${item.title} ${item.author} ${item.blurb} ${item.toc.join(" ")}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, format, facet, openOnly, savedOnly, query, collection, state.saved]);

  const clear = () => {
    setQuery("");
    setFormat("all");
    setFacet("all");
    setOpenOnly(false);
    setSavedOnly(false);
    announce("Filters cleared");
  };

  const chip = (key: string, label: string, active: boolean, onClick: () => void) => (
    <button
      key={key}
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "min-h-[36px] shrink-0 rounded-full border px-3 text-body-sm transition-colors duration-fast",
        active ? "border-accent bg-wash-selected font-medium text-ink" : "border-line text-muted hover:border-line-strong hover:text-ink",
      )}
    >
      {label}
    </button>
  );

  return (
    <div>
      <header className="mb-6 @tablet:mb-8">
        <p className="eyebrow mb-2">Library</p>
        <h1 className="text-display-lg text-ink">{title}</h1>
        <p className="mt-2 max-w-measure text-body text-muted">{description}</p>
      </header>

      <DataStates
        loading={<PageSkeleton rows={4} />}
        empty={
          <EmptyState
            icon={SearchX}
            title="Nothing here yet"
            description="This shelf is empty for your account. Saved items and course texts appear here as you add them."
          />
        }
      >
        <div className="mb-6 space-y-4">
          <SearchField value={query} onChange={setQuery} placeholder={`Search ${plural(items.length, "title")}`} label="Search the library" />

          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Format">
            {chip("all-formats", "All formats", format === "all", () => setFormat("all"))}
            {formats.map((f) => chip(`format-${f}`, FORMAT_LABEL[f], format === f, () => setFormat(f)))}
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={facetLabel}>
            {chip("all-facets", `All ${facetLabel.toLowerCase()}s`, facet === "all", () => setFacet("all"))}
            {facets.map((f) => chip(`facet-${f}`, f, facet === f, () => setFacet(f)))}
          </div>

          <div className="grid gap-4 @tablet:grid-cols-2">
            <Switch checked={openOnly} onChange={setOpenOnly} label="Open access only" description="Items you can read in full right now." />
            <Switch checked={savedOnly} onChange={setSavedOnly} label="Saved only" description={`${state.saved.length} saved across all collections.`} />
          </div>
        </div>

        <p className="mb-3 text-caption text-subtle" aria-live="polite">
          {plural(results.length, "title")}
          {results.length !== items.length ? ` of ${items.length}` : ""}
        </p>

        {results.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No matches"
            description="Nothing in this collection matches those filters."
            action={
              <button type="button" onClick={clear} className="text-body-sm text-link hover:underline">
                Clear filters
              </button>
            }
          />
        ) : (
          <ul className="space-y-3">
            {results.map((item) => (
              <li key={item.id}>
                <LibraryRow item={item} basePath={basePath} saved={state.saved.includes(item.id)} onSave={() => toggle("saved", item.id, item.title)} />
              </li>
            ))}
          </ul>
        )}
      </DataStates>
    </div>
  );
}

function LibraryRow({
  item,
  basePath,
  saved,
  onSave,
}: {
  item: LibraryItem;
  basePath: string;
  saved: boolean;
  onSave: () => void;
}) {
  return (
    <article className="plate plate-interactive flex items-start gap-3 p-4 @tablet:p-5">
      <div className="min-w-0 flex-1">
        <p className="eyebrow">
          {FORMAT_LABEL[item.format]}
          {item.course ? ` · ${item.course}` : item.subject ? ` · ${SUBJECT_NAME[item.subject]}` : ""} · {item.length}
        </p>
        <h2 className="mt-1.5 text-title text-ink">
          <Link to={`${basePath}/${item.id}`} className="hover:underline">
            {item.title}
          </Link>
        </h2>
        <p className="mt-1 text-body-sm text-muted">
          {item.author} · {item.year}
        </p>
        <p className="mt-2 text-body-sm text-muted">{item.blurb}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge tone={item.open ? "success" : "neutral"}>{item.open ? "Open access" : "Licensed"}</Badge>
          <Badge>{item.license}</Badge>
          {saved && <Badge tone="gold">Saved</Badge>}
        </div>
      </div>
      <IconButton label={saved ? `Remove ${item.title} from saved` : `Save ${item.title}`} aria-pressed={saved} onClick={onSave} className={cn(saved && "text-gold-text")}>
        <Bookmark className="h-5 w-5" aria-hidden />
      </IconButton>
    </article>
  );
}
