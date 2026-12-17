import { useEffect, useRef, useState } from "react";
import { Check, FileText, Lightbulb, Sparkles } from "lucide-react";
import { Anchor, Byline, Cite, Cited } from "../components/ai/Cite";
import { Diff, Proposal } from "../components/ai/Proposal";
import { Abstain } from "../components/ai/Ask";
import { Segmented, Switch, Tabs, TextField } from "../components/controls";
import { Orbit } from "../components/brand";
import { Badge, Button, Chip, EmptyState, ErrorState, IconButton, Meter, PageHeader, Plate, Progress, SectionHeader, Skeleton } from "../components/ui";
import { DIVISIONS } from "../data/registry";
import { usePageTitle } from "../lib/router";
import { useStore } from "../lib/store";
import { cn } from "../lib/utils";

/* ─────────────────────────────────────────────────────────────────────────────
   DESIGN SYSTEM — the live reference
   Every example on this page is the real component, in the real theme, inside
   the real frame. Nothing here is a picture of a component.
   ──────────────────────────────────────────────────────────────────────────── */

const SURFACES = ["bg-deep", "bg", "surface", "surface-2", "border", "border-strong", "input-border"];
const TEXT = ["text", "text-muted", "text-subtle", "link", "focus"];
const LIGHT = ["gold", "gold-text", "gold-fill", "ai-surface", "ai-surface-2"];
const STATUS = ["success", "success-text", "warning", "warning-text", "danger", "danger-text", "info", "info-text"];
const SUBJECTS = ["physics", "chem", "bio", "math", "cs", "econ", "english"];

const PRINCIPLES = [
  ["One plate, one card", "A plate is the only card. The rail, the top bar and the tab bar may be translucent; content never is."],
  ["Gold is a light, not a fill", "It marks Gnostiri's presence and moments of insight: a hairline, an edge, a glyph. It never becomes an area."],
  ["Serif is the machine's voice", "Anything Gnostiri authored is set in Newsreader. Anything the student wrote, or the interface says, is sans."],
  ["Provenance over confidence", "Every claim carries its source as a control. When there is no source, Gnostiri says so."],
  ["Restraint", "One gradient in the whole product. One focus ring. One transition curve. Nothing moves that does not need to."],
];

const PATTERNS = [
  ["Suggest and stage", "Notes: headings, links, gaps and cards", "A diff is shown; nothing changes until it is accepted, and every acceptance can be undone."],
  ["Act with undo", "Tutor hints, highlights, the review deck", "The action happens at once and is listed with a way back."],
  ["Ask on ambiguity", "Tutor: a thin answer", "Gnostiri asks what the student means instead of marking the answer wrong."],
  ["Abstain", "PDF, Research, Professor", "A named state for “the source does not say”, with what was searched."],
  ["Background with a digest", "The division briefing", "Work happens off-screen; the result arrives as a short paragraph with its evidence one click away."],
];

function Swatch({ name }: { name: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { state } = useStore();
  const [hex, setHex] = useState("");
  useEffect(() => {
    const v = ref.current ? getComputedStyle(ref.current).getPropertyValue(`--${name}`).trim() : "";
    const m = v.match(/^(\d+)\s+(\d+)\s+(\d+)$/);
    if (m) setHex("#" + [m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, "0")).join("").toUpperCase());
  }, [name, state.theme]);
  return (
    <div className="flex items-center gap-2.5">
      <div ref={ref} className="h-9 w-9 shrink-0 rounded-sm border border-line" style={{ background: `rgb(var(--${name}))` }} />
      <div className="min-w-0">
        <p className="truncate font-mono text-caption text-ink">--{name}</p>
        <p className="font-mono text-[11px] text-subtle">{hex}</p>
      </div>
    </div>
  );
}

export function System() {
  usePageTitle("Design system");
  const [tab, setTab] = useState("buttons");
  const [seg, setSeg] = useState("a");
  const [on, setOn] = useState(false);
  const [chip, setChip] = useState(true);

  return (
    <div className="space-y-12">
      <PageHeader
        eyebrow="Accretion"
        title="Design system"
        description="The tokens, the type, the components and the interaction patterns the prototype is built from. The contrast floors are audited by tools/contrast.mjs."
      />

      <section aria-labelledby="principles">
        <SectionHeader id="principles" title="Principles" />
        <dl className="grid gap-4 @tablet:grid-cols-2 @desktop:grid-cols-3">
          {PRINCIPLES.map(([t, d]) => (
            <Plate key={t} className="p-4">
              <dt className="text-body font-semibold text-ink">{t}</dt>
              <dd className="mt-1.5 text-body-sm text-muted">{d}</dd>
            </Plate>
          ))}
        </dl>
      </section>

      <section aria-labelledby="colour">
        <SectionHeader id="colour" title="Colour" description="Values are read from the running theme, so this table is never stale." />
        <div className="space-y-6">
          {[
            ["Surfaces and lines", SURFACES],
            ["Text", TEXT],
            ["The light, and the AI's ground", LIGHT],
            ["Status", STATUS],
            ["Subjects", SUBJECTS],
          ].map(([label, names]) => (
            <div key={label as string}>
              <h3 className="eyebrow mb-3">{label}</h3>
              <div className="grid gap-3 @tablet:grid-cols-3 @desktop:grid-cols-4">
                {(names as string[]).map((n) => (
                  <Swatch key={n} name={n} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="type">
        <SectionHeader id="type" title="Type" description="Inter Tight for display, Inter for interface and student text, Newsreader for Gnostiri's voice, JetBrains Mono for labels and code." />
        <Plate className="space-y-6 p-6">
          <div>
            <p className="eyebrow mb-2">Display · Inter Tight</p>
            <p className="text-display-xl text-ink">Understand, capture, create</p>
            <p className="mt-2 text-display-md text-ink">A heading at the display-md size</p>
          </div>
          <div>
            <p className="eyebrow mb-2">Interface · Inter</p>
            <p className="prose max-w-measure">
              The student’s own words are set in the sans face, at a comfortable measure of 68 characters. Interface sentences use the same face, so a
              reader never has to wonder whose words they are reading.
            </p>
          </div>
          <div>
            <p className="eyebrow mb-2">Gnostiri · Newsreader</p>
            <p className="scholar max-w-measure">
              Only a changing flux induces an emf. A moving magnet is the change; a still magnet is nothing. This is the voice of the machine: it is
              never used for the interface, and never used for the student.
            </p>
          </div>
          <div>
            <p className="eyebrow mb-2">Labels and code · JetBrains Mono</p>
            <p className="font-mono text-body-sm text-muted">PHY 204 · 14:02 · ε = −N dΦ/dt → √ ∝ ≈ ≠ ≡ ≤ ≥ ⌈ ⌉</p>
          </div>
        </Plate>
      </section>

      <section aria-labelledby="temper">
        <SectionHeader id="temper" title="One identity, three tempers" description="The same components at three settings. Nothing else changes between divisions." />
        <div className="grid gap-4 @desktop:grid-cols-3">
          {DIVISIONS.map((d) => (
            <div key={d.id} data-dest={d.id} className="plate p-5">
              <p className="eyebrow">{d.name}</p>
              <p className="mt-2 text-title text-ink">{d.tagline}</p>
              <p className="mt-1 text-body-sm text-muted">{d.temper}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm">Primary</Button>
                <Button size="sm" variant="secondary">Secondary</Button>
              </div>
              <div className="mt-3">
                <Progress value={62} label={`${d.name}: 62%`} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="components">
        <SectionHeader id="components" title="Components" />
        <Tabs
          items={[
            { id: "buttons", label: "Buttons" },
            { id: "controls", label: "Controls" },
            { id: "surfaces", label: "Surfaces" },
            { id: "states", label: "States" },
          ]}
          value={tab}
          onChange={setTab}
          label="Component groups"
        />
        <div className="pt-5">
          {tab === "buttons" && (
            <Plate className="space-y-5 p-6">
              <div className="flex flex-wrap items-center gap-3">
                <Button>Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="ai" icon={Sparkles}>Ask Gnostiri</Button>
                <Button variant="danger">Danger</Button>
                <Button disabled>Disabled</Button>
                <Button loading>Loading</Button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm">Small</Button>
                <Button size="md">Medium</Button>
                <Button size="lg">Large</Button>
                <IconButton label="An icon button">
                  <Lightbulb className="h-4 w-4" aria-hidden />
                </IconButton>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="neutral">Neutral</Badge>
                <Badge tone="accent">Accent</Badge>
                <Badge tone="gold">Gold</Badge>
                <Badge tone="success" icon={Check}>Machine-checked</Badge>
                <Badge tone="warning">Needs review</Badge>
                <Badge tone="danger">Danger</Badge>
                <Meter level="high" label="Confidence" />
                <Meter level="low" label="Confidence" />
              </div>
            </Plate>
          )}
          {tab === "controls" && (
            <Plate className="space-y-5 p-6">
              <div className="grid gap-4 @tablet:grid-cols-2">
                <TextField label="A text field" hint="With a hint underneath." placeholder="Type here" />
                <TextField label="A field with an error" error="Say what is wrong, and how to fix it." defaultValue="PHY 204" />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Segmented
                  items={[
                    { value: "a", label: "Simpler" },
                    { value: "b", label: "Standard" },
                    { value: "c", label: "Deeper" },
                  ]}
                  value={seg}
                  onChange={setSeg}
                  label="Example segmented control"
                />
                <Chip pressed={chip} onClick={() => setChip(!chip)} icon={FileText}>
                  A chip
                </Chip>
              </div>
              <Switch label="A switch" description="A switch is for a setting that takes effect at once." checked={on} onChange={setOn} />
            </Plate>
          )}
          {tab === "surfaces" && (
            <div className="grid gap-4 @tablet:grid-cols-2">
              <Plate className="p-5">
                <p className="eyebrow">Plate</p>
                <p className="mt-2 text-body-sm text-muted">The one card: a sheet with a hairline and a top-lit edge.</p>
              </Plate>
              <Plate variant="inset" className="p-5">
                <p className="eyebrow">Inset</p>
                <p className="mt-2 text-body-sm text-muted">A well inside a plate, for secondary content.</p>
              </Plate>
              <div className="ai-surface p-5">
                <p className="eyebrow text-gold-text">AI surface</p>
                <p className="scholar-sm mt-2">The ground behind anything Gnostiri authored. Opaque, so text is measured against it.</p>
              </div>
              <div className="plate ai-edge p-5">
                <p className="eyebrow">AI edge</p>
                <p className="scholar-sm mt-2">A gold light on one edge, for an annotation or an aside.</p>
              </div>
              <div className="plate lens p-5">
                <p className="eyebrow">Lens</p>
                <p className="mt-2 text-body-sm text-muted">The one gradient in the product: a hairline of the three division lights bent through gold.</p>
              </div>
              <div className="board rounded-md border border-line p-5">
                <p className="eyebrow">Board</p>
                <p className="mt-2 text-body-sm text-muted">The Professor’s writing surface.</p>
              </div>
            </div>
          )}
          {tab === "states" && (
            <div className="grid gap-4 @tablet:grid-cols-3">
              <div className="space-y-3" aria-busy="true" aria-label="Loading example">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-9 w-2/3" />
                <Skeleton className="h-24 w-full rounded-md" />
                <p className="text-caption text-subtle">Loading: a skeleton in the shape of the thing, never a spinner over the page.</p>
              </div>
              <EmptyState title="Nothing here yet" description="An empty state says what will appear here and gives one action." />
              <ErrorState description="A named failure, with what was kept and what to do next." action={<Button size="sm">Try again</Button>} />
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="ai">
        <SectionHeader id="ai" title="Gnostiri's patterns" description="The AI is a colleague working on the same document, not a chat window beside it." />
        <div className="grid items-start gap-4 @laptop:grid-cols-2">
          <Proposal local id="system-demo" title="Add the heading “Cell structure”" next="Adds a heading above your lines. Your words are not changed.">
            <Diff
              lines={[
                { kind: "add", text: <span className="font-medium">Cell structure</span> },
                { kind: "same", text: "cell = basic unit of life, all living things" },
                { kind: "same", text: "nucleus controls activities, has DNA" },
              ]}
            />
          </Proposal>
          <div className="space-y-4">
            <div className="ai-surface lens overflow-hidden">
              <div className="flex items-center gap-2.5 px-4 py-2.5">
                <Orbit size={16} busy className="text-gold" />
                <p className="text-body-sm font-medium text-ink">Reading your step</p>
              </div>
              <ol className="space-y-1.5 border-t border-gold/15 px-4 py-3 text-body-sm text-muted">
                <li className="flex gap-2.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 text-success-text" aria-hidden /> Reading your working
                </li>
                <li className="flex gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-line-strong" aria-hidden /> Comparing it with what this step needs
                </li>
              </ol>
            </div>
            <p className="scholar-sm">
              A synthesis with its sources: the evidence that a ban reduces litter is strong <Cite n={1} label="Plastic waste in Lagos" />{" "}
              <Cite n={4} label="Plastic bag bans: Kenya and Rwanda" />, and enforcement decides the outcome <Cite n={2} />.
            </p>
            <p className="text-body-sm text-muted">
              <Cited text="Inline markers work too: [1] and [4] are controls, not footnotes." onCite={() => {}} />
            </p>
            <div className="flex flex-wrap gap-2">
              <Anchor text="p. 3 · Lenz's law" onClick={() => {}} />
              <Byline>from the document</Byline>
            </div>
            <Abstain
              title="The document does not answer that"
              detail="I looked through the document for “capacitance” and found no passage that answers it. I would rather say so than guess."
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="patterns">
        <SectionHeader id="patterns" title="Interaction patterns" description="Each AI action is classified by how reversible it is and what it costs, and the pattern follows." />
        <Plate>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="px-4 py-3 text-caption font-medium text-subtle">Pattern</th>
                  <th scope="col" className="px-4 py-3 text-caption font-medium text-subtle">Where</th>
                  <th scope="col" className="px-4 py-3 text-caption font-medium text-subtle">Rule</th>
                </tr>
              </thead>
              <tbody>
                {PATTERNS.map(([p, w, r]) => (
                  <tr key={p} className="border-b border-line last:border-b-0">
                    <th scope="row" className="px-4 py-3 text-body-sm font-medium text-ink">{p}</th>
                    <td className="px-4 py-3 text-body-sm text-muted">{w}</td>
                    <td className="px-4 py-3 text-body-sm text-muted">{r}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Plate>
      </section>

      <section aria-labelledby="a11y">
        <SectionHeader id="a11y" title="Accessibility" />
        <ul className="grid gap-3 @tablet:grid-cols-2">
          {[
            ["Contrast", "Body text clears 7:1; every other text and every control boundary clears 4.5:1 and 3:1. Audited in both themes, for all three accents."],
            ["Focus", "One focus ring: the theme's ink, 2px, offset. It clears 3:1 on every surface by construction."],
            ["Targets", "Every control is at least 44px on phone and tablet. Inline citation chips are exempt as inline controls."],
            ["Motion", "Reduced motion stops transitions and streaming text. Nothing that carries meaning depends on movement."],
            ["State", "No state is carried by colour alone: every concept state, every verdict and every stance has a word and a mark."],
            ["Structure", "One live region, one focus trap per dialog, a skip link, and headings in order on every page."],
          ].map(([t, d]) => (
            <li key={t}>
              <Plate className="h-full p-4">
                <p className="text-body font-semibold text-ink">{t}</p>
                <p className="mt-1.5 text-body-sm text-muted">{d}</p>
              </Plate>
            </li>
          ))}
        </ul>
        <p className={cn("mt-4 text-caption text-subtle")}>
          The token file is the source of truth: src/styles/tokens.css. Run <code>node tools/contrast.mjs</code> after any change to it.
        </p>
      </section>
    </div>
  );
}
