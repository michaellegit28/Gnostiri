import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Bell, Check, ChevronDown, Home, Menu, Moon, Search, Sun } from "lucide-react";
import { LiveRegion, OverlayRoot, useOverlayCount } from "../../lib/a11y";
import { Link, useRoute } from "../../lib/router";
import { useStore } from "../../lib/store";
import { cn, shortcut, useFrame } from "../../lib/utils";
import { NOTIFICATIONS, USER } from "../../data/user";
import { Mark, Spark } from "../brand";
import { Dialog, Popover } from "../overlay";
import { TutorPanel, TutorSheet } from "../tutor/TutorPanel";
import { Avatar, Badge, IconButton, Kbd } from "../ui";
import { CommandPalette } from "./CommandPalette";
import { DESTINATIONS, GLOBAL_NAV, NAV, destFromPath, destinationById, type NavItem } from "./nav";

/* ─────────────────────────────────────────────────────────────────────────────
   APP SHELL
   Phone: a top bar, the reading region, a tab bar and a Tutor button.
   Tablet: an icon rail replaces the tab bar.
   Laptop: the rail gains labels; content may use two columns.
   Desktop: the Tutor docks beside the content instead of covering it.

   The reading region (#main) is the only scrolling element, so the navigation
   never moves and a route change can return the reader to the top of the page.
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

/** Names the current page in the breadcrumb. One call per view. */
export function useCrumb(crumb: string) {
  const { setCrumb } = useContext(CrumbContext);
  useEffect(() => {
    setCrumb(crumb);
    return () => setCrumb(null);
  }, [crumb, setCrumb]);
}

export function AppShell({ children }: { children: ReactNode }) {
  const { state, setTutor } = useStore();
  const frame = useFrame();
  const overlayCount = useOverlayCount();
  const shellRef = useRef<HTMLDivElement>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [crumb, setCrumb] = useState<string | null>(null);

  // While a modal is open the shell is inert: the keyboard and screen readers
  // cannot leave the dialog.
  useEffect(() => {
    if (shellRef.current) shellRef.current.inert = overlayCount > 0;
  }, [overlayCount]);

  // Global shortcuts. ⌘K opens search, ⌘J toggles the Tutor.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      } else if (k === "j") {
        e.preventDefault();
        setTutor(!state.tutorOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state.tutorOpen, setTutor]);

  const ui = useRef<UIValue>({
    openPalette: () => setPaletteOpen(true),
    closePalette: () => setPaletteOpen(false),
    openMore: () => setMoreOpen(true),
    closeMore: () => setMoreOpen(false),
  }).current;

  const docked = state.tutorOpen && frame.isDesktop;

  return (
    <UIContext.Provider value={ui}>
      <CrumbContext.Provider value={{ crumb, setCrumb }}>
        <div className="relative flex h-full w-full overflow-hidden bg-bg text-ink">
          <div className="atmosphere" aria-hidden />

          <div ref={shellRef} className="relative z-10 flex h-full w-full min-w-0 flex-col @tablet:flex-row">
            <a href="#main" className="skip-link">
              Skip to main content
            </a>

            <Rail />
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              <TopBar />
              <main
                id="main"
                tabIndex={-1}
                className="min-h-0 flex-1 overflow-y-auto focus:outline-none"
              >
                <div className="mx-auto w-full max-w-container px-4 pb-24 pt-5 @tablet:px-6 @tablet:pb-12 @tablet:pt-7 @laptop:px-8">
                  {children}
                </div>
              </main>
            </div>
            <BottomTabs />

            {docked && <TutorPanel onClose={() => setTutor(false)} />}

            {/* Phone: the Tutor floats above the tab bar. */}
            {!frame.isTablet && !state.tutorOpen && (
              <button
                type="button"
                onClick={() => setTutor(true)}
                aria-label="Ask Tutor"
                className="fixed bottom-[calc(var(--tabbar-h)+1rem+env(safe-area-inset-bottom))] right-4 z-bar grid h-14 w-14 place-items-center rounded-full bg-gold-fill text-gold-on shadow-gold transition-transform duration-fast active:scale-95"
              >
                <Spark size={22} />
              </button>
            )}
          </div>

          <LiveRegion />
          <OverlayRoot />
          {state.tutorOpen && !docked && <TutorSheet onClose={() => setTutor(false)} />}
          {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} />}
          {moreOpen && <MoreSheet onClose={() => setMoreOpen(false)} />}
        </div>
      </CrumbContext.Provider>
    </UIContext.Provider>
  );
}

/* ── Rail ───────────────────────────────────────────────────────────────── */

function RailTip({ label }: { label: string }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute left-full top-1/2 z-popover ml-2 hidden -translate-y-1/2 whitespace-nowrap rounded-xs border border-line bg-surface-2 px-2 py-1 text-caption text-ink shadow-raised group-hover:block group-focus-visible:block @laptop:hidden"
    >
      {label}
    </span>
  );
}

function Rail() {
  const route = useRoute();
  const { state, setTutor } = useStore();
  const dest = destFromPath(route.path);
  const laneLine =
    dest === "highschool"
      ? `${USER.highschool.klass} · ${USER.highschool.exam}`
      : dest === "discovery"
        ? "Open learning"
        : `${USER.university.level} · ${USER.university.department}`;

  return (
    <nav
      aria-label="Primary"
      className="hidden shrink-0 flex-col border-r border-line bg-surface/60 @tablet:flex @tablet:w-[var(--rail-w-collapsed)] @laptop:w-[var(--rail-w)]"
    >
      <Link
        to="/"
        aria-label="Gnostiri home"
        className="flex h-[var(--topbar-h)] shrink-0 items-center justify-center gap-2.5 px-4 @laptop:justify-start"
      >
        <Mark size={30} />
        <span className="sr-only font-display text-title font-semibold tracking-tight text-ink @laptop:not-sr-only">
          Gnostiri
        </span>
      </Link>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        <p className="eyebrow sr-only px-2 pb-2 pt-3 @laptop:not-sr-only">Destinations</p>
        <ul className="space-y-1">
          {DESTINATIONS.map((d) => {
            const active = dest === d.id;
            return (
              <li key={d.id}>
                <Link
                  to={d.home}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex min-h-[48px] items-center justify-center gap-3 rounded-sm px-2 py-1.5 transition-colors duration-fast @laptop:justify-start",
                    active ? "bg-wash-selected text-ink" : "text-muted hover:bg-wash-hover hover:text-ink",
                  )}
                >
                  <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-sm"
                    style={{
                      background: `rgb(var(${d.token}) / ${active ? 0.24 : 0.12})`,
                      color: `rgb(var(${d.token}))`,
                    }}
                  >
                    <d.icon className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="sr-only min-w-0 flex-1 @laptop:not-sr-only">
                    <span className="block truncate text-body-sm font-medium">{d.name}</span>
                    <span className="block truncate font-mono text-[11px] text-subtle">{d.status()}</span>
                  </span>
                  <RailTip label={d.name} />
                </Link>
              </li>
            );
          })}
        </ul>

        {dest && (
          <div className="mt-5">
            <p className="eyebrow sr-only px-2 pb-2 @laptop:not-sr-only">{destinationById(dest).name}</p>
            <ul className="space-y-0.5">
              {NAV[dest].map((item) => {
                const active = item.active(route.path);
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex min-h-[44px] items-center justify-center gap-3 rounded-sm px-2 text-body-sm transition-colors duration-fast @laptop:justify-start @laptop:px-2.5",
                        active ? "bg-wash-selected font-medium text-ink" : "text-muted hover:bg-wash-hover hover:text-ink",
                      )}
                    >
                      {active && <span className="absolute bottom-2 left-0 top-2 w-0.5 rounded-full bg-accent" aria-hidden />}
                      <item.icon className={cn("h-5 w-5 shrink-0", active && "text-accent-text")} aria-hidden />
                      <span className="sr-only flex-1 truncate @laptop:not-sr-only">{item.label}</span>
                      {item.badge && (
                        <span className="sr-only @laptop:not-sr-only">
                          <Badge tone="success" dot>
                            {item.badge}
                          </Badge>
                        </span>
                      )}
                      <RailTip label={item.label} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <div className="shrink-0 space-y-2 border-t border-line p-3">
        <button
          type="button"
          onClick={() => setTutor(!state.tutorOpen)}
          aria-pressed={state.tutorOpen}
          className="group relative flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-sm border border-gold/30 bg-gold/10 px-3 text-body-sm font-medium text-gold-text transition-colors duration-fast hover:bg-gold/20 @laptop:justify-start"
        >
          <Spark size={16} />
          <span className="sr-only flex-1 text-left @laptop:not-sr-only">
            {state.tutorOpen ? "Hide Tutor" : "Ask Tutor"}
          </span>
          <span className="sr-only @laptop:not-sr-only">
            <Kbd>{shortcut("J")}</Kbd>
          </span>
          <RailTip label="Ask Tutor" />
        </button>

        <Link
          to="/settings"
          className="group relative flex min-h-[44px] items-center justify-center gap-2.5 rounded-sm px-1.5 py-1 transition-colors duration-fast hover:bg-wash-hover @laptop:justify-start"
        >
          <Avatar name={USER.name} />
          <span className="sr-only min-w-0 flex-1 @laptop:not-sr-only">
            <span className="block truncate text-body-sm font-medium text-ink">{USER.name}</span>
            <span className="block truncate text-caption text-subtle">{laneLine}</span>
          </span>
          <RailTip label={`${USER.name} · Settings`} />
        </Link>
      </div>
    </nav>
  );
}

/* ── Top bar ────────────────────────────────────────────────────────────── */

function TopBar() {
  const route = useRoute();
  const { state, setTheme } = useStore();
  const { openPalette, openMore } = useUI();
  const { crumb } = useContext(CrumbContext);
  const dest = destFromPath(route.path);
  const destination = dest ? destinationById(dest) : null;
  const section = dest ? NAV[dest].find((i) => i.active(route.path)) : undefined;
  const showSection = section && destination && section.to !== destination.home;

  return (
    <header className="flex h-[var(--topbar-h)] shrink-0 items-center gap-2 border-b border-line bg-bg/80 px-3 backdrop-blur-md @tablet:px-6 @laptop:px-8">
      <button
        type="button"
        onClick={openMore}
        aria-haspopup="dialog"
        className="flex min-h-[44px] items-center gap-2 rounded-sm px-2 text-left transition-colors duration-fast hover:bg-wash-hover @tablet:hidden"
      >
        <Mark size={26} />
        <span className="text-body font-semibold text-ink">{destination ? destination.name : "Gnostiri"}</span>
        <ChevronDown className="h-4 w-4 text-muted" aria-hidden />
      </button>

      <nav aria-label="Breadcrumb" className="hidden min-w-0 @tablet:block">
        <ol className="flex min-w-0 items-center gap-2 text-body-sm">
          <li className="shrink-0">
            <Link to={destination ? destination.home : "/"} className="text-muted transition-colors hover:text-ink">
              {destination ? destination.name : "Home"}
            </Link>
          </li>
          {showSection && (
            <>
              <li aria-hidden className="text-subtle">
                /
              </li>
              <li className="shrink-0">
                <Link to={section.to} className="text-muted transition-colors hover:text-ink">
                  {section.label}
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

      <div className="ml-auto flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={openPalette}
          aria-label="Search courses, books, topics and cups"
          className="flex h-10 w-10 items-center justify-center gap-2 rounded-sm border border-line bg-surface-2 text-muted transition-colors duration-fast hover:border-line-strong hover:text-ink @laptop:h-10 @laptop:w-auto @laptop:justify-start @laptop:px-3"
        >
          <Search className="h-4 w-4 shrink-0" aria-hidden />
          <span className="sr-only @laptop:not-sr-only">Search…</span>
          <span className="sr-only @laptop:not-sr-only">
            <Kbd>{shortcut("K")}</Kbd>
          </span>
        </button>

        <IconButton
          label={state.theme === "dark" ? "Switch to the Paper theme" : "Switch to the Night Scholar theme"}
          onClick={() => setTheme(state.theme === "dark" ? "light" : "dark")}
        >
          {state.theme === "dark" ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
        </IconButton>

        <NotificationsButton />

        <Link to="/settings" aria-label="Account and settings" className="rounded-full p-1">
          <Avatar name={USER.name} />
        </Link>
      </div>
    </header>
  );
}

function NotificationsButton() {
  const { state, toggle } = useStore();
  const unread = NOTIFICATIONS.filter((n) => !state.dismissed.includes(n.id));
  return (
    <Popover
      label="Notifications"
      trigger={({ open, toggle: t, ref }) => (
        <IconButton
          ref={ref}
          label={`Notifications${unread.length ? `, ${unread.length} unread` : ""}`}
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={t}
        >
          <Bell className="h-5 w-5" aria-hidden />
          {unread.length > 0 && <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-gold" aria-hidden />}
        </IconButton>
      )}
    >
      {(close) => (
        <div>
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-body-sm font-semibold text-ink">Notifications</h2>
            {unread.length > 0 && (
              <button
                type="button"
                onClick={() => unread.forEach((n) => toggle("dismissed", n.id))}
                className="rounded-xs text-caption text-link hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {NOTIFICATIONS.map((n) => {
              const isUnread = !state.dismissed.includes(n.id);
              return (
                <li key={n.id} className="border-b border-line last:border-b-0">
                  <Link
                    to={n.to}
                    onClick={() => {
                      if (isUnread) toggle("dismissed", n.id);
                      close();
                    }}
                    className="flex gap-3 px-4 py-3 transition-colors hover:bg-wash-hover"
                  >
                    <span
                      className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", isUnread ? "bg-gold" : "bg-transparent")}
                      aria-hidden
                    />
                    <span className="min-w-0">
                      <span className={cn("block text-body-sm", isUnread ? "font-medium text-ink" : "text-muted")}>
                        {n.title}
                      </span>
                      <span className="block text-caption text-subtle">{n.meta}</span>
                    </span>
                    {isUnread && <span className="sr-only">Unread</span>}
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

/* ── Tab bar (phone) ────────────────────────────────────────────────────── */

function BottomTabs() {
  const route = useRoute();
  const { openMore } = useUI();
  const dest = destFromPath(route.path);
  const items: NavItem[] = dest
    ? NAV[dest].slice(0, 4)
    : [
        { label: "Home", short: "Home", to: "/", icon: Home, active: (p) => p === "/" },
        ...GLOBAL_NAV,
      ];

  return (
    <nav
      aria-label="Primary"
      className="flex shrink-0 items-stretch border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] @tablet:hidden"
    >
      {items.map((item) => {
        const active = item.active(route.path);
        return (
          <Link
            key={item.to}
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

/* ── Menu (phone): destinations, this destination's pages, and the rest ─── */

function MoreSheet({ onClose }: { onClose: () => void }) {
  const route = useRoute();
  const dest = destFromPath(route.path);
  const { state, setTutor } = useStore();

  const row = (item: NavItem) => (
    <li key={item.to}>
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
        {item.badge && (
          <Badge tone="success" dot className="ml-auto">
            {item.badge}
          </Badge>
        )}
      </Link>
    </li>
  );

  return (
    <Dialog title="Menu" onClose={onClose} size="sm">
      <div className="space-y-6">
        <section aria-labelledby="more-dest">
          <h3 id="more-dest" className="eyebrow mb-2">
            Destinations
          </h3>
          <ul className="space-y-1">
            {DESTINATIONS.map((d) => {
              const active = dest === d.id;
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
                      style={{ background: `rgb(var(${d.token}) / 0.14)`, color: `rgb(var(${d.token}))` }}
                    >
                      <d.icon className="h-5 w-5" aria-hidden />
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
          <section aria-labelledby="more-nav">
            <h3 id="more-nav" className="eyebrow mb-2">
              {destinationById(dest).name}
            </h3>
            <ul className="space-y-0.5">{NAV[dest].map(row)}</ul>
          </section>
        )}

        <section aria-labelledby="more-global">
          <h3 id="more-global" className="eyebrow mb-2">
            Gnostiri
          </h3>
          <ul className="space-y-0.5">
            {row({ label: "Home", short: "Home", to: "/", icon: Home, active: (p) => p === "/" })}
            {GLOBAL_NAV.map(row)}
          </ul>
          <button
            type="button"
            onClick={() => {
              onClose();
              setTutor(!state.tutorOpen);
            }}
            className="mt-3 flex min-h-[44px] w-full items-center gap-3 rounded-sm border border-gold/30 bg-gold/10 px-3 text-body font-medium text-gold-text transition-colors duration-fast hover:bg-gold/20"
          >
            <Spark size={16} />
            {state.tutorOpen ? "Hide Tutor" : "Ask Tutor"}
          </button>
        </section>
      </div>
    </Dialog>
  );
}

