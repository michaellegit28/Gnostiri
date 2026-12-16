import { useState } from "react";
import { Inbox, Play } from "lucide-react";
import { usePageTitle } from "../lib/router";
import { cn, shortcut } from "../lib/utils";
import { Checkbox, SearchField, Segmented, Select, Switch, TextField, Textarea } from "../components/controls";
import { useCrumb } from "../components/shell/AppShell";
import {
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  Countdown,
  EmptyState,
  ErrorState,
  IconButton,
  Kbd,
  Meridian,
  Metric,
  Plate,
  PlateLink,
  Ring,
  SectionHeader,
  Skeleton,
  Sparkline,
  type Tone,
} from "../components/ui";

/* ── Design system ─────────────────────────────────────────────────────────
   The living style guide: every token, primitive and state the prototype
   uses, on one page, in the current theme. DESIGN_SYSTEM.md is the written
   version of what this page shows.                                      */

const PRIMITIVES = [
  ["bg-deep", "Deepest ground: splash, scrims"],
  ["bg", "Page ground"],
  ["surface", "Plates, rail, sheets"],
  ["surface-2", "Inputs, inset wells, hover rows"],
  ["border", "Hairlines"],
  ["border-strong", "Control borders, selected edges"],
  ["input-border", "Form controls"],
];

const TEXT = [
  ["text", "Primary text"],
  ["text-muted", "Secondary text"],
  ["text-subtle", "Lowest text step"],
  ["text-placeholder", "Placeholders"],
  ["link", "Links"],
  ["focus", "Focus ring"],
];

const SEMANTIC = [
  ["accent", "The destination you are in"],
  ["accent-text", "Accent as text"],
  ["gold", "The spark: Tutor and insight"],
  ["gold-text", "Gold as body text"],
  ["gold-fill", "Brand mark, flat art"],
  ["success", "Success"],
  ["warning", "Warning"],
  ["danger", "Danger"],
  ["info", "Information"],
];

const SUBJECTS = ["physics", "chem", "bio", "math", "cs", "econ", "english"];

/** Class names are written out in full so Tailwind can find them. */
const TYPE = [
  ["text-display-xl", "display-xl", "Display XL"],
  ["text-display-lg", "display-lg", "Display LG"],
  ["text-display-md", "display-md", "Display MD"],
  ["text-title", "title", "Title"],
  ["text-body-lg", "body-lg", "Body large"],
  ["text-body", "body", "Body"],
  ["text-body-sm", "body-sm", "Body small"],
  ["text-caption", "caption", "Caption"],
  ["text-micro", "micro", "MICRO"],
] as const;

const TONES: Tone[] = ["neutral", "accent", "gold", "success", "warning", "danger", "info"];

function Swatch({ token, note }: { token: string; note?: string }) {
  return (
    <li className="flex items-center gap-3 rounded-sm border border-line bg-surface p-3">
      <span
        className="grid h-10 w-10 shrink-0 place-items-center rounded-xs ring-1 ring-inset ring-line"
        style={{ background: `rgb(var(--${token}))` }}
        aria-hidden
      />
      <span className="min-w-0">
        <span className="block font-mono text-caption text-ink">--{token}</span>
        {note && <span className="block text-caption text-subtle">{note}</span>}
      </span>
    </li>
  );
}

export function System() {
  usePageTitle("Design system");
  useCrumb("Design system");
  const [tab, setTab] = useState("one");
  const [on, setOn] = useState(true);
  const [checked, setChecked] = useState(true);
  const [query, setQuery] = useState("");
  const [replay, setReplay] = useState(0);

  return (
    <div className="max-w-container">
      <header className="mb-8">
        <p className="eyebrow mb-2">Meridian</p>
        <h1 className="text-display-lg text-ink">Design system</h1>
        <p className="mt-2 max-w-measure text-body text-muted">
          One dark theme, one light theme, one accent contract per destination, and a small set of primitives that every screen is built from.
          Switch the theme in the top bar to see every example in both.
        </p>
      </header>

      <section className="mb-12" aria-labelledby="colour">
        <SectionHeader id="colour" title="Colour" description="Every colour is a token. Components never name a hex value." />
        <h3 className="eyebrow mb-3">Surfaces and lines</h3>
        <ul className="mb-6 grid gap-3 @tablet:grid-cols-2 @desktop:grid-cols-3">
          {PRIMITIVES.map(([token, note]) => (
            <Swatch key={token} token={token} note={note} />
          ))}
        </ul>
        <h3 className="eyebrow mb-3">Text and focus</h3>
        <ul className="mb-6 grid gap-3 @tablet:grid-cols-2 @desktop:grid-cols-3">
          {TEXT.map(([token, note]) => (
            <li key={token} className="flex items-center gap-3 rounded-sm border border-line bg-surface p-3">
              <span
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xs bg-bg text-body font-semibold ring-1 ring-inset ring-line"
                style={{ color: `rgb(var(--${token}))` }}
                aria-hidden
              >
                Aa
              </span>
              <span className="min-w-0">
                <span className="block font-mono text-caption text-ink">--{token}</span>
                <span className="block text-caption text-subtle">{note}</span>
              </span>
            </li>
          ))}
        </ul>
        <h3 className="eyebrow mb-3">Semantic</h3>
        <ul className="mb-6 grid gap-3 @tablet:grid-cols-2 @desktop:grid-cols-3">
          {SEMANTIC.map(([token, note]) => (
            <Swatch key={token} token={token} note={note} />
          ))}
        </ul>
        <h3 className="eyebrow mb-3">Destinations and subjects</h3>
        <ul className="grid gap-3 @tablet:grid-cols-2 @desktop:grid-cols-3">
          {["hs-accent", "uni-accent", "disc-accent"].map((token) => (
            <Swatch key={token} token={token} note="Destination accent" />
          ))}
          {SUBJECTS.map((s) => (
            <Swatch key={s} token={`subj-${s}`} note="Subject identity" />
          ))}
        </ul>
      </section>

      <section className="mb-12" aria-labelledby="type">
        <SectionHeader id="type" title="Type" description="Inter Tight for display, Inter for reading, JetBrains Mono for numbers and labels." />
        <div className="plate divide-y divide-line">
          {TYPE.map(([cls, name, label]) => (
            <div key={name} className="flex flex-col gap-1 p-4 @tablet:flex-row @tablet:items-baseline @tablet:gap-6">
              <span className="w-32 shrink-0 font-mono text-caption text-subtle">{name}</span>
              <span className={cn(cls, "text-ink")}>{label} — the quick brown fox</span>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-12" aria-labelledby="buttons">
        <SectionHeader id="buttons" title="Buttons" description="Five variants, three sizes, 44px minimum height on touch." />
        <div className="plate space-y-6 p-5">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="gold">Ask the Tutor</Button>
            <Button variant="danger">Danger</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
            <Button disabled>Disabled</Button>
            <Button loading>Loading</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <IconButton label="Play animation" onClick={() => setReplay((r) => r + 1)}>
              <Play className="h-5 w-5" aria-hidden />
            </IconButton>
            <Kbd>{shortcut("K")}</Kbd>
            <span className="text-caption text-subtle">
              One focus ring everywhere: <Kbd>Tab</Kbd> to see it.
            </span>
          </div>
        </div>
      </section>

      <section className="mb-12" aria-labelledby="badges">
        <SectionHeader id="badges" title="Badges and metrics" description="Status is a word, never a colour alone." />
        <div className="plate space-y-6 p-5">
          <div className="flex flex-wrap gap-2">
            {TONES.map((tone) => (
              <Badge key={tone} tone={tone}>
                {tone}
              </Badge>
            ))}
            <Badge tone="success" dot>
              Live
            </Badge>
          </div>
          <div className="grid gap-6 @tablet:grid-cols-3">
            <Metric label="Composite" value="71" delta="+5 since Mock 1" tone="success" />
            <Metric label="League" value="2,460" delta="140 to Fellow" />
            <Metric label="Streak" value="12 days" />
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <Ring value={0.71} label="71 percent">
              <span className="font-mono text-caption text-ink">71%</span>
            </Ring>
            <div className="w-56">
              <Meridian value={64} target={80} label="Chemistry: 64 of a target of 80" />
            </div>
            <Sparkline values={[52, 56, 55, 61, 66, 71]} label="Mock scores rising from 52 to 71" />
            <Countdown seconds={3_725} className="text-mono-lg text-ink" />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Avatar name="Tolu Adeyemi" />
            <Avatar name="Amina Bello" size="lg" />
            <AvatarGroup names={["Adebayo O.", "Zainab L.", "Kelechi E.", "Amina B.", "Tunde B."]} />
          </div>
        </div>
      </section>

      <section className="mb-12" aria-labelledby="plates">
        <SectionHeader id="plates" title="Plates" description="One card. Variants change the surface, not the shape." />
        <div className="grid gap-4 @tablet:grid-cols-2 @desktop:grid-cols-3">
          <Plate className="p-4">Default</Plate>
          <Plate variant="inset" className="p-4">
            Inset
          </Plate>
          <Plate variant="quiet" className="p-4">
            Quiet
          </Plate>
          <Plate variant="raised" className="p-4">
            Raised
          </Plate>
          <Plate variant="selected" className="p-4">
            Selected
          </Plate>
          <PlateLink to="/system" className="p-4">
            Interactive plate link
          </PlateLink>
        </div>
      </section>

      <section className="mb-12" aria-labelledby="controls">
        <SectionHeader id="controls" title="Controls" description="Labelled, 44px tall, with one focus ring." />
        <div className="plate grid gap-6 p-5 @tablet:grid-cols-2">
          <TextField label="Full name" defaultValue="Tolu Adeyemi" hint="As it appears on your certificate." />
          <TextField label="Email" defaultValue="tolu" error="Enter a valid email address." />
          <Select
            label="Course"
            value="phy"
            onChange={() => {}}
            options={[
              { value: "phy", label: "PHY 204 · Thermodynamics" },
              { value: "csc", label: "CSC 201 · Data structures" },
            ]}
          />
          <SearchField value={query} onChange={setQuery} placeholder="Search" label="Search example" />
          <Textarea label="Note" placeholder="What stood out?" rows={3} />
          <div className="space-y-5">
            <Switch checked={on} onChange={setOn} label="Reduce motion" description="Stops transitions and streaming text." />
            <Checkbox checked={checked} onChange={setChecked} label="Email me when a hall opens" description="One message per sitting." />
            <Segmented
              label="Example segmented control"
              value={tab}
              onChange={setTab}
              items={[
                { value: "one", label: "One" },
                { value: "two", label: "Two" },
                { value: "three", label: "Three" },
              ]}
            />
          </div>
        </div>
      </section>

      <section className="mb-12" aria-labelledby="states">
        <SectionHeader id="states" title="States" description="Loading, empty and error are designed, not default." />
        <div className="grid gap-4 @laptop:grid-cols-3">
          <div className="plate space-y-3 p-5" aria-busy="true" aria-label="Loading example">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-20 w-full rounded-sm" />
          </div>
          <EmptyState icon={Inbox} title="Nothing here yet" description="This will fill in as soon as there is something to show." />
          <ErrorState description="The connection dropped before this could load." action={<Button size="sm">Try again</Button>} />
        </div>
      </section>

      <section aria-labelledby="motion">
        <SectionHeader id="motion" title="Motion" description="Three durations, three easings, and two ways to turn it off." />
        <div className="plate p-5">
          <div key={replay} className="grid gap-3 @tablet:grid-cols-3">
            {(
              [
                ["animate-fade-in", "fade-in"],
                ["animate-fade-up", "fade-up"],
                ["animate-sheet-up", "sheet-up"],
              ] as const
            ).map(([cls, name]) => (
              <div key={name} className={cn(cls, "rounded-sm border border-line bg-surface-2 p-4")}>
                <span className="font-mono text-caption text-ink">{name}</span>
                <span className="mt-1 block text-caption text-subtle">Press the play button above to replay.</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-body-sm text-muted">
            Motion is disabled by the system setting or by the Reduce motion switch. Lite mode removes the atmosphere and blur but keeps the transitions.
          </p>
        </div>
      </section>
    </div>
  );
}
