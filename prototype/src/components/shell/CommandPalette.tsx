import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { BookOpen, Compass, FileText, Library, Trophy, type LucideIcon } from "lucide-react";
import { announce, useFocusTrap, useModal, useOverlayRoot } from "../../lib/a11y";
import { useNavigate } from "../../lib/router";
import { cn } from "../../lib/utils";
import { TOPICS } from "../../data/discovery";
import { CUPS } from "../../data/highschool";
import { FORMAT_LABEL, LIBRARY } from "../../data/library";
import type { DestId } from "../../data/types";
import { COURSES, courseSlug } from "../../data/university";
import { SearchField } from "../controls";
import { Kbd } from "../ui";
import { DESTINATIONS, GLOBAL_NAV, NAV, destinationById } from "./nav";

/* ─────────────────────────────────────────────────────────────────────────────
   COMMAND PALETTE (⌘K)
   One search across every destination: pages, courses, lessons, topics,
   library items and competitions. Results are grouped; the keyboard never
   leaves the search field.
   ──────────────────────────────────────────────────────────────────────────── */

type Entry = { id: string; group: string; label: string; meta: string; to: string; icon: LucideIcon; terms: string };

const INDEX: Entry[] = [
  ...DESTINATIONS.map((d) => ({
    id: `dest-${d.id}`,
    group: "Destinations",
    label: d.name,
    meta: d.status(),
    to: d.home,
    icon: d.icon,
    terms: `${d.promise} ${d.highlights.join(" ")}`,
  })),
  ...(Object.keys(NAV) as DestId[]).flatMap((dest) =>
    NAV[dest].map((n) => ({
      id: `nav-${n.to}`,
      group: `${destinationById(dest).name} pages`,
      label: n.label,
      meta: "",
      to: n.to,
      icon: n.icon,
      terms: n.short,
    })),
  ),
  ...GLOBAL_NAV.map((n) => ({ id: `nav-${n.to}`, group: "Gnostiri", label: n.label, meta: "", to: n.to, icon: n.icon, terms: n.short })),
  ...COURSES.map((c) => ({
    id: `course-${c.code}`,
    group: "Courses",
    label: `${c.code} · ${c.title}`,
    meta: c.lecturer,
    to: `/university/course/${courseSlug(c.code)}`,
    icon: BookOpen,
    terms: c.code,
  })),
  ...COURSES.flatMap((c) =>
    c.lessons.map((l) => ({
      id: `lesson-${l.id}`,
      group: "Lessons",
      label: l.title,
      meta: c.code,
      to: `/university/course/${courseSlug(c.code)}/lesson/${l.id}`,
      icon: FileText,
      terms: `${c.code} ${l.keyTerms.map((t) => t.term).join(" ")}`,
    })),
  ),
  ...TOPICS.map((t) => ({
    id: `topic-${t.slug}`,
    group: "Topics",
    label: t.title,
    meta: t.field,
    to: `/discovery/topic/${t.slug}`,
    icon: Compass,
    terms: `${t.field} ${t.summary}`,
  })),
  ...LIBRARY.map((item) => ({
    id: `lib-${item.id}`,
    group: "Library",
    label: item.title,
    meta: item.author,
    to: `/${item.collection}/library/${item.id}`,
    icon: Library,
    terms: `${item.author} ${item.course ?? ""} ${FORMAT_LABEL[item.format]} ${item.blurb}`,
  })),
  ...CUPS.map((cup) => ({
    id: `cup-${cup.id}`,
    group: "Competitions",
    label: cup.name,
    meta: cup.format,
    to: `/highschool/league?cup=${cup.id}`,
    icon: Trophy,
    terms: cup.tagline,
  })),
];

function search(query: string): Entry[] {
  const q = query.trim().toLowerCase();
  if (!q) return INDEX.slice(0, 9);
  const scored: { entry: Entry; score: number; order: number }[] = [];
  INDEX.forEach((entry, order) => {
    const label = entry.label.toLowerCase();
    const haystack = `${label} ${entry.meta} ${entry.terms} ${entry.group}`.toLowerCase();
    if (!haystack.includes(q)) return;
    const score = label.startsWith(q) ? 3 : label.includes(q) ? 2 : 1;
    scored.push({ entry, score, order });
  });
  scored.sort((a, b) => b.score - a.score || a.order - b.order);
  return scored.slice(0, 14).map((s) => s.entry);
}

export function CommandPalette({ onClose }: { onClose: () => void }) {
  const root = useOverlayRoot();
  const panel = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  useModal();
  useFocusTrap(panel, true, onClose);

  const results = useMemo(() => search(query), [query]);

  useEffect(() => {
    setActive(0);
    if (query.trim()) announce(`${results.length} ${results.length === 1 ? "result" : "results"}`);
  }, [query, results.length]);

  useEffect(() => {
    document.getElementById(`palette-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!root) return null;

  const open = (entry: Entry) => {
    onClose();
    navigate(entry.to);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(Math.max(0, results.length - 1));
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      open(results[active]);
    }
  };

  let lastGroup = "";

  return createPortal(
    <div className="fixed inset-0 z-overlay flex items-end justify-center @tablet:items-start @tablet:px-6 @tablet:pt-[10vh]">
      <div className="absolute inset-0 animate-fade-in bg-scrim" onClick={onClose} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Search Gnostiri"
        tabIndex={-1}
        className="dialog-panel relative z-10 flex max-h-[86%] w-full flex-col overflow-hidden rounded-t-lg border border-line bg-surface shadow-overlay @tablet:max-w-xl @tablet:rounded-lg"
      >
        <div className="shrink-0 border-b border-line p-3">
          <SearchField
            value={query}
            onChange={setQuery}
            onKeyDown={onKeyDown}
            placeholder="Search courses, lessons, topics, books and cups"
            label="Search Gnostiri"
            autoFocus
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {results.length === 0 ? (
            <p className="px-3 py-10 text-center text-body-sm text-muted">
              Nothing matches “{query}”. Try a course code, a topic or an author.
            </p>
          ) : (
            <ul id="palette-list" role="listbox" aria-label="Results">
              {results.map((entry, i) => {
                const showGroup = entry.group !== lastGroup;
                lastGroup = entry.group;
                const Icon = entry.icon;
                return (
                  <li key={entry.id} role="presentation">
                    {showGroup && (
                      <p className="eyebrow px-3 pb-1 pt-3 first:pt-1" role="presentation">
                        {entry.group}
                      </p>
                    )}
                    <button
                      type="button"
                      role="option"
                      id={`palette-opt-${i}`}
                      aria-selected={i === active}
                      tabIndex={-1}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => open(entry)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-left transition-colors duration-micro",
                        i === active ? "bg-wash-selected text-ink" : "text-muted hover:bg-wash-hover",
                      )}
                    >
                      <Icon className={cn("h-4 w-4 shrink-0", i === active && "text-accent-text")} aria-hidden />
                      <span className="min-w-0 flex-1 truncate text-body-sm">{entry.label}</span>
                      {entry.meta && <span className="max-w-[40%] shrink-0 truncate text-caption text-subtle">{entry.meta}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-3 py-2 text-caption text-subtle">
          <span>
            <Kbd>↑</Kbd> <Kbd>↓</Kbd> move
          </span>
          <span>
            <Kbd>Enter</Kbd> open
          </span>
          <span>
            <Kbd>Esc</Kbd> close
          </span>
        </div>
      </div>
    </div>,
    root,
  );
}
