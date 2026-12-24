import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { FileText, Maximize2, Moon, Network, NotebookPen, Sun, Type, Waves, type LucideIcon } from "lucide-react";
import { announce, useFocusTrap, useModal, useOverlayRoot } from "../../lib/a11y";
import { useNavigate } from "../../lib/router";
import { cn } from "../../lib/utils";
import { CAPABILITIES, DIVISIONS, capPath, contextsFor, divisionById } from "../../data/registry";
import { sourcesFor } from "../../data/corpus";
import { GRAPHS } from "../../data/knowledge";
import type { DestId } from "../../data/types";
import { useStore } from "../../lib/store";
import { SearchField } from "../controls";
import { Kbd } from "../ui";
import { DIVISION_ICON, GLOBAL_NAV, destFromPath } from "./nav";

/* ─────────────────────────────────────────────────────────────────────────────
   COMMAND PALETTE (⌘K)
   One field for going anywhere and doing anything: divisions, workspaces,
   the material Gnostiri can read, the concepts on the map, and the display
   settings. Results are grouped; the keyboard never leaves the search field.
   ──────────────────────────────────────────────────────────────────────────── */

type Entry = {
  id: string;
  group: string;
  label: string;
  meta: string;
  to?: string;
  run?: () => void;
  icon: LucideIcon;
  terms: string;
};

const SOURCE_ICON = { document: FileText, lecture: Waves, note: NotebookPen };

export function CommandPalette({ onClose }: { onClose: () => void }) {
  const root = useOverlayRoot();
  const panel = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { state, setTheme, setFocus, setLite, setTextScale } = useStore();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  useModal();
  useFocusTrap(panel, true, onClose);

  const dest = destFromPath(window.location.hash.replace(/^#/, "") || "/");

  const index = useMemo<Entry[]>(() => {
    const out: Entry[] = [];
    const divisions: DestId[] = dest ? [dest, ...DIVISIONS.map((d) => d.id).filter((d) => d !== dest)] : DIVISIONS.map((d) => d.id);

    for (const d of divisions) {
      const division = divisionById(d);
      out.push({
        id: `div-${d}`,
        group: "Divisions",
        label: division.name,
        meta: division.status(),
        to: division.home,
        icon: DIVISION_ICON[d],
        terms: `${division.tagline} ${division.promise}`,
      });
    }

    for (const d of divisions) {
      const division = divisionById(d);
      for (const c of CAPABILITIES) {
        out.push({
          id: `cap-${d}-${c.id}`,
          group: dest === d ? `${division.name} workspaces` : `${division.name}`,
          label: c.name[d],
          meta: c.pattern,
          to: capPath(d, c.id),
          icon: c.icon,
          terms: `${c.short[d]} ${c.promise[d]} ${c.group}`,
        });
      }
      for (const ctx of contextsFor(d)) {
        out.push({
          id: `ctx-${ctx.id}`,
          group: dest === d ? "Contexts" : `${division.name}`,
          label: ctx.line,
          meta: ctx.title,
          to: division.home,
          icon: DIVISION_ICON[d],
          terms: `${ctx.code ?? ""} ${ctx.title} ${ctx.subject}`,
        });
      }
      for (const s of sourcesFor(d, true)) {
        out.push({
          id: `src-${s.id}`,
          group: dest === d ? "Your material" : `${division.name}`,
          label: s.title,
          meta: `${s.meta} · ${s.origin}`,
          to: s.kind === "document" ? capPath(d, "pdf") : s.kind === "lecture" ? capPath(d, "lecture") : capPath(d, "notes"),
          icon: SOURCE_ICON[s.kind],
          terms: `${s.title} ${s.subject} ${s.origin}`,
        });
      }
      for (const n of GRAPHS[d].nodes) {
        out.push({
          id: `node-${n.id}`,
          group: dest === d ? "Concepts" : `${division.name}`,
          label: n.label,
          meta: n.course ?? n.subject,
          to: `${capPath(d, "knowledge")}?node=${n.id}`,
          icon: Network,
          terms: `${n.label} ${n.blurb} ${n.course ?? ""} ${n.subject}`,
        });
      }
    }

    for (const n of GLOBAL_NAV) {
      out.push({ id: `global-${n.id}`, group: "Gnostiri", label: n.label, meta: "", to: n.to, icon: n.icon, terms: n.short });
    }

    out.push(
      {
        id: "act-theme",
        group: "Display",
        label: state.theme === "dark" ? "Switch to the Light theme" : "Switch to the Dark theme",
        meta: "",
        icon: state.theme === "dark" ? Sun : Moon,
        terms: "theme dark light appearance contrast",
        run: () => setTheme(state.theme === "dark" ? "light" : "dark"),
      },
      {
        id: "act-focus",
        group: "Display",
        label: state.focus ? "Leave focus mode" : "Enter focus mode",
        meta: "",
        icon: Maximize2,
        terms: "focus concentration distraction",
        run: () => setFocus(!state.focus),
      },
      {
        id: "act-lite",
        group: "Display",
        label: state.lite ? "Turn off Lite mode" : "Turn on Lite mode",
        meta: "",
        icon: Maximize2,
        terms: "lite blur performance low end",
        run: () => setLite(!state.lite),
      },
      {
        id: "act-text",
        group: "Display",
        label: state.textScale === "large" ? "Default text size" : "Large text",
        meta: "",
        icon: Type,
        terms: "text size large accessibility",
        run: () => setTextScale(state.textScale === "large" ? "default" : "large"),
      },
    );
    return out;
  }, [dest, setFocus, setLite, setTextScale, setTheme, state.focus, state.lite, state.textScale, state.theme]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return index.slice(0, 10);
    const scored: { entry: Entry; score: number; order: number }[] = [];
    index.forEach((entry, order) => {
      const label = entry.label.toLowerCase();
      const haystack = `${label} ${entry.meta} ${entry.terms} ${entry.group}`.toLowerCase();
      if (!haystack.includes(q)) return;
      const score = label.startsWith(q) ? 3 : label.includes(q) ? 2 : 1;
      scored.push({ entry, score, order });
    });
    scored.sort((a, b) => b.score - a.score || a.order - b.order);
    return scored.slice(0, 14).map((s) => s.entry);
  }, [index, query]);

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
    if (entry.run) entry.run();
    else if (entry.to) navigate(entry.to);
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
        aria-label="Search and commands"
        tabIndex={-1}
        className="dialog-panel relative z-10 flex max-h-[86%] w-full flex-col overflow-hidden rounded-t-lg border border-line bg-surface shadow-overlay @tablet:max-w-xl @tablet:rounded-lg"
      >
        <div className="shrink-0 border-b border-line p-3">
          <SearchField
            value={query}
            onChange={setQuery}
            onKeyDown={onKeyDown}
            placeholder="Search workspaces, your material, concepts and settings"
            label="Search and commands"
            autoFocus
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {results.length === 0 ? (
            <p className="px-3 py-10 text-center text-body-sm text-muted">
              Nothing matches “{query}”. Try a course code, a concept, or the name of a workspace.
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
