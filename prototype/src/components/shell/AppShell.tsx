import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type FocusEvent as ReactFocusEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Check, ChevronDown, Maximize2, Menu, Minimize2, Moon, Search, Sun, WifiOff } from "lucide-react";
import { DIVISIONS, capabilityById, divisionById } from "../../data/registry";
import { USER } from "../../data/user";
import type { DestId } from "../../data/types";
import { useAiBusy } from "../../lib/ai";
import { LiveRegion, OverlayRoot, useOverlayCount } from "../../lib/a11y";
import { Link, useRoute } from "../../lib/router";
import { useStore } from "../../lib/store";
import { cn, shortcut } from "../../lib/utils";
import { Mark, Orbit } from "../brand";
import { Dialog, Popover } from "../overlay";
import { Avatar, Button, IconButton, Kbd } from "../ui";
import { CommandPalette } from "./CommandPalette";
import { DIVISION_ICON, GLOBAL_NAV, capFromPath, destFromPath, groupedNav, homeItem, tabNav, type NavItem } from "./nav";

/* ─────────────────────────────────────────────────────────────────────────────
   APP SHELL
   Phone: a top bar, the reading region and a tab bar.
   Tablet: an icon rail replaces the tab bar.
   Laptop: the rail gains labels; workspaces may use two columns.

   The reading region (#main) is the only scrolling element, so navigation
   never moves and a route change can return the reader to the top of the page.

   Focus mode steps the navigation back and removes the atmosphere, for the
   times when the work is all that should be on screen.
   ──────────────────────────────────────────────────────────────────────────── */

type UIValue = {
  openPalette: () => void;
  closePalette: () => void;
  openMore: () => void;
  closeMore: () => void;
};

const UIContext = createContext<UIValue | null>(null);
export function useUI() {
  const v = useContext(UIContext);
  if (!v) throw new Error("useUI must be used inside <AppShell>");
  return v;
}

const CrumbContext = createContext<{ crumb: string | null; setCrumb: (c: string | null) => void }>({
  crumb: null,
  setCrumb: () => {},
});

/** Names the current view in the breadcrumb. One call per view. */
export function useCrumb(crumb: string) {
  const { setCrumb } = useContext(CrumbContext);
  useEffect(() => {
    setCrumb(crumb);
    return () => setCrumb(null);
  }, [crumb, setCrumb]);
}

export function AppShell({ children }: { children: ReactNode }) {
  const { state, setFocus, update } = useStore();
  const route = useRoute();
  const overlayCount = useOverlayCount();
  const shellRef = useRef<HTMLDivElement>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [crumb, setCrumb] = useState<string | null>(null);
  const dest = destFromPath(route.path);

  // Remember the division for the front door's "Continue" line.
  useEffect(() => {
    if (dest) update((s) => (s.lastDest === dest ? s : { ...s, lastDest: dest }));
  }, [dest, update]);

  // While a modal is open the shell is inert: the keyboard and screen readers
  // cannot leave the dialog.
  useEffect(() => {
    if (shellRef.current) shellRef.current.inert = overlayCount > 0;
  }, [overlayCount]);

  // Global shortcuts: ⌘K opens search, ⌘. toggles focus mode. Escape leaves
  // focus mode, but only when nothing else is open to receive it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key === ".") {
        e.preventDefault();
        setFocus(!state.focus);
        return;
      }
      if (e.key === "Escape" && state.focus && overlayCount === 0 && !paletteOpen) {
        const el = document.activeElement;
        const typing = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;
        if (!typing) setFocus(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [overlayCount, paletteOpen, setFocus, state.focus]);

  const ui = useRef<UIValue>({
    openPalette: () => setPaletteOpen(true),
    closePalette: () => setPaletteOpen(false),
    openMore: () => setMoreOpen(true),
    closeMore: () => setMoreOpen(false),
  }).current;

  return (
    <UIContext.Provider value={ui}>
      <CrumbContext.Provider value={{ crumb, setCrumb }}>
        <div
          data-focus={state.focus ? "true" : "false"}
          className="relative flex h-full w-full overflow-hidden bg-bg text-ink"
        >
          <div className="atmosphere" aria-hidden />

          <div ref={shellRef} className="relative z-10 flex h-full w-full min-w-0 flex-col @tablet:flex-row">
            <a href="#main" className="skip-link">
              Skip to main content
            </a>

            {!state.focus && <Rail />}

            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              <TopBar />
              <main id="main" tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto focus:outline-none">
                <div className="mx-auto w-full max-w-container px-4 pb-24 pt-5 @tablet:px-6 @tablet:pb-12 @tablet:pt-7 @laptop:px-8">
                  {children}
                </div>
              </main>
            </div>

            {!state.focus && <BottomTabs />}
          </div>

          <LiveRegion />
          <OverlayRoot />
          {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} />}
          {moreOpen && <MoreSheet onClose={() => setMoreOpen(false)} />}
        </div>
      </CrumbContext.Provider>
    </UIContext.Provider>
  );
}

/* ── Rail ───────────────────────────────────────────────────────────────── */

type RailTipProps = {
  onPointerEnter: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerLeave: () => void;
  onFocus: (e: ReactFocusEvent<HTMLElement>) => void;
  onBlur: () => void;
};

/**
 * The collapsed rail shows icons only, so each item names itself in a tip on
 * hover and on keyboard focus. One tip is drawn beside the rail, not inside
 * each item: the rail's scrolling list would clip a tip that lives in it.
 */
function useRailTip() {
  const [tip, setTip] = useState<{ label: string; top: number } | null>(null);
  const show = useCallback((label: string, el: HTMLElement) => {
    const nav = el.closest("nav");
    // Labels are visible in the wide rail, so there is nothing to explain.
    if (!nav || nav.offsetWidth > 120) return setTip(null);
    const n = nav.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    // Rects are in screen pixels; the rail's own coordinates may be scaled.
    setTip({ label, top: (r.top - n.top + r.height / 2) / (n.width / nav.offsetWidth || 1) });
  }, []);
  const hide = useCallback(() => setTip(null), []);
  const tipProps = useCallback(
    (label: string): RailTipProps => ({
      onPointerEnter: (e) => {
        if (e.pointerType === "mouse") show(label, e.currentTarget);
      },
      onPointerLeave: hide,
      onFocus: (e) => {
        if (e.currentTarget.matches(":focus-visible")) show(label, e.currentTarget);
      },
      onBlur: hide,
    }),
    [show, hide],
  );
  return { tip, tipProps, hideTip: hide };
}

function Rail() {
  const route = useRoute();
  const { state, setFocus } = useStore();
  const dest = destFromPath(route.path);
  const division = dest ? divisionById(dest) : null;
  const groups = dest ? groupedNav(dest) : [];
  const home = dest ? homeItem(dest) : null;
  const { tip, tipProps, hideTip } = useRailTip();

  return (
    <nav
      aria-label="Primary"
      className="relative hidden shrink-0 flex-col border-r border-line bg-surface/60 @tablet:flex @tablet:w-[var(--rail-w-collapsed)] @desktop:w-[var(--rail-w)]"
    >
      <Link
        to="/"
        aria-label="Gnostiri home"
        className="flex h-[var(--topbar-h)] shrink-0 items-center justify-center gap-2.5 px-4 @desktop:justify-start"
      >
        <Mark size={30} />
        <span className="sr-only font-display text-title font-semibold tracking-tight text-ink @desktop:not-sr-only">
          Gnostiri
        </span>
      </Link>

      {/* The switcher sits above the scrolling list, not inside it: its panel
          would otherwise be clipped by the list's overflow. */}
      <div className="shrink-0 px-3">
        <DivisionSwitcher current={dest} tip={tipProps} hideTip={hideTip} />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        {dest && home && (
          <ul className="mt-4 space-y-0.5">
            <li>
              <RailLink item={home} active={home.active(route.path)} tip={tipProps} />
            </li>
          </ul>
        )}

        {groups.map((group) => (
          <div key={group.id} className="mt-4">
            <p className="eyebrow sr-only px-2 pb-1.5 @desktop:not-sr-only">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.id}>
                  <RailLink item={item} active={item.active(route.path)} tip={tipProps} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="shrink-0 space-y-1 border-t border-line p-3">
        <button
          type="button"
          onClick={() => setFocus(!state.focus)}
          {...tipProps("Focus mode")}
          className="group relative flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-sm px-2 text-body-sm text-muted transition-colors duration-fast hover:bg-wash-hover hover:text-ink @desktop:min-h-[38px] @desktop:justify-start"
        >
          <Maximize2 className="h-4 w-4 shrink-0" aria-hidden />
          <span className="sr-only flex-1 text-left @desktop:not-sr-only">Focus mode</span>
          <span className="sr-only @desktop:not-sr-only">
            <Kbd>{shortcut(".")}</Kbd>
          </span>
        </button>

        <Link
          to="/settings"
          {...tipProps(`${USER.name} · Settings`)}
          className="group relative flex min-h-[44px] items-center justify-center gap-2.5 rounded-sm px-1.5 py-1 transition-colors duration-fast hover:bg-wash-hover @desktop:justify-start"
        >
          <Avatar name={USER.name} />
          <span className="sr-only min-w-0 flex-1 @desktop:not-sr-only">
            <span className="block truncate text-body-sm font-medium text-ink">{USER.name}</span>
            <span className="block truncate text-caption text-subtle">{division ? division.name : "Settings"}</span>
          </span>
        </Link>
      </div>

      {tip && (
        <span
          aria-hidden
          style={{ top: tip.top }}
          className="pointer-events-none absolute left-full z-popover ml-2 -translate-y-1/2 whitespace-nowrap rounded-xs border border-line bg-surface-2 px-2 py-1 text-caption text-ink shadow-raised"
        >
          {tip.label}
        </span>
      )}
    </nav>
  );
}

function RailLink({ item, active, tip }: { item: NavItem; active: boolean; tip: (label: string) => RailTipProps }) {
  return (
    <Link
      to={item.to}
      aria-current={active ? "page" : undefined}
      {...tip(item.label)}
      className={cn(
        "group relative flex min-h-[44px] items-center justify-center gap-3 rounded-sm px-2 text-body-sm transition-colors duration-fast @desktop:min-h-[38px] @desktop:justify-start @desktop:px-2.5",
        active ? "bg-wash-selected font-medium text-ink" : "text-muted hover:bg-wash-hover hover:text-ink",
      )}
    >
      {active && <span className="absolute bottom-2 left-0 top-2 w-0.5 rounded-full bg-accent" aria-hidden />}
      <item.icon className={cn("h-5 w-5 shrink-0", active && "text-accent-text")} aria-hidden />
      <span className="sr-only min-w-0 flex-1 truncate @desktop:not-sr-only">{item.label}</span>
    </Link>
  );
}

function DivisionSwitcher({ current, tip, hideTip }: { current: DestId | null; tip: (label: string) => RailTipProps; hideTip: () => void }) {
  const division = current ? divisionById(current) : null;
  const Icon = current ? DIVISION_ICON[current] : null;
  return (
    <Popover
      label="Switch division"
      widthClass="w-[min(20rem,calc(100cqw-2rem))]"
      trigger={({ open, toggle, ref }) => (
        <button
          ref={ref}
          type="button"
          onClick={() => {
            hideTip();
            toggle();
          }}
          {...tip(division ? division.name : "Choose a division")}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={division ? `${division.name}. Switch division` : "Choose a division"}
          className="group relative mt-3 flex min-h-[48px] w-full items-center justify-center gap-3 rounded-sm border border-line bg-surface-2/70 px-2 py-1.5 text-left transition-colors duration-fast hover:border-line-strong @desktop:justify-start @desktop:px-2.5"
        >
          {Icon ? (
            <span
              className="grid h-8 w-8 shrink-0 place-items-center rounded-sm"
              style={{ background: `rgb(var(${division!.token}) / 0.18)`, color: `rgb(var(${division!.token}))` }}
            >
              <Icon className="h-4 w-4" aria-hidden />
            </span>
          ) : (
            <Mark size={28} />
          )}
          <span className="sr-only min-w-0 flex-1 @desktop:not-sr-only">
            <span className="block truncate text-body-sm font-medium text-ink">{division ? division.name : "Choose a division"}</span>
            <span className="block truncate font-mono text-[11px] text-subtle">{division ? division.status() : "High School, University, Discovery"}</span>
          </span>
          <ChevronDown className="sr-only h-4 w-4 shrink-0 text-muted @desktop:not-sr-only" aria-hidden />
        </button>
      )}
    >
      {(close) => (
        <div className="p-2">
          <p className="px-2 pb-1.5 pt-1 text-caption text-subtle">One account. Three divisions.</p>
          <ul className="space-y-0.5">
            {DIVISIONS.map((d) => {
              const DIcon = DIVISION_ICON[d.id];
              const active = d.id === current;
              return (
                <li key={d.id}>
                  <Link
                    to={d.home}
                    onClick={close}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-[48px] items-center gap-3 rounded-sm px-2 py-1.5 transition-colors duration-fast",
                      active ? "bg-wash-selected" : "hover:bg-wash-hover",
                    )}
                  >
                    <span
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-sm"
                      style={{ background: `rgb(var(${d.token}) / 0.18)`, color: `rgb(var(${d.token}))` }}
                    >
                      <DIcon className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-body-sm font-medium text-ink">{d.name}</span>
                      <span className="block truncate font-mono text-[11px] text-subtle">{d.status()}</span>
                    </span>
                    {active && <Check className="h-4 w-4 text-accent-text" aria-hidden />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Popover>
  );
}

/* ── Top bar ────────────────────────────────────────────────────────────── */

function TopBar() {
  const route = useRoute();
  const { state, setTheme, setFocus } = useStore();
  const { openPalette, openMore } = useUI();
  const { crumb } = useContext(CrumbContext);
  const busy = useAiBusy();
  const dest = destFromPath(route.path);
  const division = dest ? divisionById(dest) : null;
  const capId = capFromPath(route.path);
  const cap = capId ? capabilityById(capId) : null;
  const capName = cap && dest ? cap.name[dest] : null;

  return (
    <header className="flex h-[var(--topbar-h)] shrink-0 items-center gap-2 border-b border-line bg-bg/80 px-3 backdrop-blur-md @tablet:px-6 @laptop:px-8">
      {/* Phone: the division, which opens the menu. */}
      <button
        type="button"
        onClick={openMore}
        aria-haspopup="dialog"
        className="flex min-h-[44px] items-center gap-2 rounded-sm px-2 text-left transition-colors duration-fast hover:bg-wash-hover @tablet:hidden"
      >
        <Mark size={26} />
        <span className="text-body font-semibold text-ink">{division ? division.name : "Gnostiri"}</span>
        <ChevronDown className="h-4 w-4 text-muted" aria-hidden />
      </button>

      {/* Tablet and up: where you are, or what Gnostiri is doing. */}
      <div className="hidden min-w-0 flex-1 @tablet:block">
        {busy ? (
          <p role="status" aria-live="polite" className="flex min-w-0 items-center gap-2 text-body-sm text-ink">
            <Orbit size={16} busy className="text-gold" />
            <span className="min-w-0 truncate">
              <span className="text-muted">Gnostiri is working:</span> {busy}
            </span>
          </p>
        ) : (
          <nav aria-label="Breadcrumb" className="min-w-0">
            <ol className="flex min-w-0 items-center gap-2 text-body-sm">
              <li className="shrink-0">
                <Link to={division ? division.home : "/"} className="text-muted transition-colors hover:text-ink">
                  {division ? division.name : "Gnostiri"}
                </Link>
              </li>
              {capName && (
                <>
                  <li aria-hidden className="text-subtle">
                    /
                  </li>
                  <li className="shrink-0">
                    <Link to={`/${dest}/${capId}`} className="text-muted transition-colors hover:text-ink">
                      {capName}
                    </Link>
                  </li>
                </>
              )}
              {crumb && (
                <>
                  <li aria-hidden className="text-subtle">
                    /
                  </li>
                  <li aria-current="page" className="min-w-0 truncate font-medium text-ink">
                    {crumb}
                  </li>
                </>
              )}
            </ol>
          </nav>
        )}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1">
        {state.focus && (
          <Button size="sm" variant="secondary" icon={Minimize2} onClick={() => setFocus(false)} className="mr-1">
            Leave focus
          </Button>
        )}

        <button
          type="button"
          onClick={openPalette}
          aria-label="Search and commands"
          className="flex h-11 w-11 items-center justify-center gap-2 rounded-sm border border-line bg-surface-2 text-muted transition-colors duration-fast hover:border-line-strong hover:text-ink @laptop:h-10 @laptop:w-auto @laptop:justify-start @laptop:px-3"
        >
          <Search className="h-4 w-4 shrink-0" aria-hidden />
          <span className="sr-only @laptop:not-sr-only">Search or jump to…</span>
          <span className="sr-only @laptop:not-sr-only">
            <Kbd>{shortcut("K")}</Kbd>
          </span>
        </button>

        <ActivityButton />

        <IconButton
          label={state.theme === "dark" ? "Switch to the Paper theme" : "Switch to the Midnight theme"}
          onClick={() => setTheme(state.theme === "dark" ? "light" : "dark")}
        >
          {state.theme === "dark" ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
        </IconButton>

        <Link to="/settings" aria-label="Account and settings" className="hidden min-h-[44px] min-w-[44px] place-items-center rounded-full @tablet:grid">
          <Avatar name={USER.name} />
        </Link>
      </div>
    </header>
  );
}

/* ── Gnostiri's activity ────────────────────────────────────────────────────
   One place to see what the AI has done, in the order it did it, with a link
   to where. It is a log, not a conversation.                                  */

function ActivityButton() {
  const { state } = useStore();
  const busy = useAiBusy();
  const offline = state.aiState === "offline";
  return (
    <Popover
      label="Gnostiri's activity"
      widthClass="w-[min(24rem,calc(100cqw-2rem))]"
      trigger={({ open, toggle, ref }) => (
        <IconButton
          ref={ref}
          label={`Gnostiri's activity${offline ? " (offline)" : ""}`}
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={toggle}
        >
          <Orbit size={20} busy={Boolean(busy)} className={offline ? "text-subtle" : "text-gold"} />
        </IconButton>
      )}
    >
      {(close) => (
        <div>
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <Orbit size={15} className="text-gold" />
            <h2 className="text-body-sm font-semibold text-ink">Gnostiri's activity</h2>
          </div>
          {offline && (
            <p className="flex items-start gap-2 border-b border-line bg-danger/5 px-4 py-3 text-caption text-muted">
              <WifiOff className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger-text" aria-hidden />
              <span>Offline. Gnostiri will not act until the connection is back. Nothing you have written is affected.</span>
            </p>
          )}
          {state.activity.length === 0 ? (
            <p className="px-4 py-8 text-center text-body-sm text-muted">
              Nothing yet. Every action Gnostiri takes is listed here, with a link to where it happened.
            </p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {state.activity.slice(0, 12).map((a) => (
                <li key={a.id} className="border-b border-line last:border-b-0">
                  {a.to ? (
                    <Link to={a.to} onClick={close} className="block px-4 py-3 transition-colors hover:bg-wash-hover">
                      <ActivityRow a={a} />
                    </Link>
                  ) : (
                    <div className="px-4 py-3">
                      <ActivityRow a={a} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Popover>
  );
}

function ActivityRow({ a }: { a: { at: string; title: string; detail?: string } }) {
  return (
    <>
      <span className="block text-body-sm text-ink">{a.title}</span>
      <span className="mt-0.5 block text-caption text-subtle">
        {a.at}
        {a.detail ? ` · ${a.detail}` : ""}
      </span>
    </>
  );
}

/* ── Tab bar (phone) ────────────────────────────────────────────────────── */

function BottomTabs() {
  const route = useRoute();
  const { openMore } = useUI();
  const dest = destFromPath(route.path);
  const items: NavItem[] = dest
    ? tabNav(dest)
    : [{ id: "/", label: "Home", short: "Home", to: "/", icon: DIVISION_ICON.university, active: (p) => p === "/" }];

  return (
    <nav
      aria-label="Primary"
      className="flex shrink-0 items-stretch border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] @tablet:hidden"
    >
      {items.map((item) => {
        const active = item.active(route.path);
        return (
          <Link
            key={item.id}
            to={item.to}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex min-h-[var(--tabbar-h)] flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors duration-fast",
              active ? "text-ink" : "text-muted hover:text-ink",
            )}
          >
            {active && <span className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-accent" aria-hidden />}
            <item.icon className={cn("h-5 w-5", active && "text-accent-text")} aria-hidden />
            <span>{item.short}</span>
          </Link>
        );
      })}
      <button
        type="button"
        onClick={openMore}
        aria-haspopup="dialog"
        className="flex min-h-[var(--tabbar-h)] flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted transition-colors duration-fast hover:text-ink"
      >
        <Menu className="h-5 w-5" aria-hidden />
        <span>More</span>
      </button>
    </nav>
  );
}

/* ── Menu (phone): divisions, every capability, and the rest ────────────── */

function MoreSheet({ onClose }: { onClose: () => void }) {
  const route = useRoute();
  const dest = destFromPath(route.path);
  const { state, setFocus } = useStore();

  const row = (item: NavItem) => (
    <li key={item.id}>
      <Link
        to={item.to}
        onClick={onClose}
        aria-current={item.active(route.path) ? "page" : undefined}
        className={cn(
          "flex min-h-[44px] items-center gap-3 rounded-sm px-2 text-body transition-colors duration-fast",
          item.active(route.path) ? "bg-wash-selected font-medium text-ink" : "text-ink hover:bg-wash-hover",
        )}
      >
        <item.icon className="h-5 w-5 shrink-0 text-muted" aria-hidden />
        {item.label}
      </Link>
    </li>
  );

  return (
    <Dialog title="Menu" onClose={onClose} size="sm">
      <div className="space-y-6">
        <section aria-labelledby="more-divisions">
          <h3 id="more-divisions" className="eyebrow mb-2">
            Divisions
          </h3>
          <ul className="space-y-1">
            {DIVISIONS.map((d) => {
              const active = dest === d.id;
              const DIcon = DIVISION_ICON[d.id];
              return (
                <li key={d.id}>
                  <Link
                    to={d.home}
                    onClick={onClose}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-sm px-2 py-2.5 transition-colors duration-fast",
                      active ? "bg-wash-selected" : "hover:bg-wash-hover",
                    )}
                  >
                    <span
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-sm"
                      style={{ background: `rgb(var(${d.token}) / 0.18)`, color: `rgb(var(${d.token}))` }}
                    >
                      <DIcon className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-body font-medium text-ink">{d.name}</span>
                      <span className="block truncate font-mono text-[11px] text-subtle">{d.status()}</span>
                    </span>
                    {active && <Check className="h-4 w-4 text-accent-text" aria-hidden />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {dest && (
          <section aria-labelledby="more-capabilities">
            <h3 id="more-capabilities" className="eyebrow mb-2">
              {divisionById(dest).name}
            </h3>
            <ul className="space-y-0.5">{row(homeItem(dest))}</ul>
            {groupedNav(dest).map((g) => (
              <div key={g.id} className="mt-3">
                <p className="px-2 pb-1 text-caption text-subtle">{g.label}</p>
                <ul className="space-y-0.5">{g.items.map(row)}</ul>
              </div>
            ))}
          </section>
        )}

        <section aria-labelledby="more-global">
          <h3 id="more-global" className="eyebrow mb-2">
            Gnostiri
          </h3>
          <ul className="space-y-0.5">{GLOBAL_NAV.map(row)}</ul>
          <button
            type="button"
            onClick={() => {
              onClose();
              setFocus(!state.focus);
            }}
            className="mt-3 flex min-h-[44px] w-full items-center gap-3 rounded-sm border border-line bg-surface-2 px-3 text-body text-ink transition-colors duration-fast hover:border-line-strong"
          >
            <Maximize2 className="h-4 w-4 text-muted" aria-hidden />
            Focus mode
          </button>
        </section>
      </div>
    </Dialog>
  );
}
