import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Switch } from "../components/controls";
import { Button, PageHeader, Plate, SectionHeader } from "../components/ui";
import { usePageTitle } from "../lib/router";
import { useStore, type Theme } from "../lib/store";
import { cn } from "../lib/utils";

/* ─────────────────────────────────────────────────────────────────────────────
   SETTINGS
   The display and accessibility switches, and an honest account of what the
   prototype keeps. There is no account, no password and no server here.
   ──────────────────────────────────────────────────────────────────────────── */

const THEMES: { id: Theme; name: string; note: string }[] = [
  { id: "dark", name: "Dark", note: "True near-black neutrals for long sessions and dim rooms." },
  { id: "light", name: "Light", note: "Soft white neutrals for daylight and print." },
];

export function Settings() {
  usePageTitle("Settings");
  const { state, setTheme, setMotion, setLite, setTextScale, setFocus, reset } = useStore();
  const [confirm, setConfirm] = useState(false);

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <PageHeader
        eyebrow="Gnostiri"
        title="Settings"
        description="How Gnostiri looks and behaves on this device. These are the same switches the product would ship with."
      />

      <section aria-labelledby="theme-heading">
        <SectionHeader
          id="theme-heading"
          title="Appearance"
          description="Dark and Light — two neutral themes, one gold accent, both held to the same contrast floors."
        />
        <div role="radiogroup" aria-labelledby="theme-heading" className="grid gap-3 @tablet:grid-cols-2">
          {THEMES.map((t) => {
            const active = state.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTheme(t.id)}
                className={cn(
                  "flex items-center gap-4 rounded-md border p-4 text-left transition-colors duration-fast",
                  active ? "border-accent bg-wash-selected" : "border-line bg-surface hover:border-line-strong",
                )}
              >
                <span data-theme={t.id} className="grid h-16 w-20 shrink-0 grid-cols-2 grid-rows-2 gap-1 rounded-sm border border-line bg-bg p-1.5" aria-hidden>
                  <span className="rounded-xs bg-surface" />
                  <span className="rounded-xs bg-accent" />
                  <span className="rounded-xs bg-gold" />
                  <span className="rounded-xs bg-surface-2" />
                </span>
                <span className="min-w-0">
                  <span className="block text-body font-semibold text-ink">{t.name}</span>
                  <span className="mt-0.5 block text-body-sm text-muted">{t.note}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="reading-heading">
        <SectionHeader id="reading-heading" title="Reading and motion" />
        <Plate className="divide-y divide-line">
          <div className="p-4">
            <Switch
              label="Reduce motion"
              description="Stops transitions and streaming text. Nothing that carries meaning depends on movement."
              checked={state.motion === "reduce"}
              onChange={(v) => setMotion(v ? "reduce" : "auto")}
            />
          </div>
          <div className="p-4">
            <Switch
              label="Lite mode"
              description="Removes blur, grain and glow. For older devices, and for anyone who finds them distracting."
              checked={state.lite}
              onChange={setLite}
            />
          </div>
          <div className="p-4">
            <Switch
              label="Large text"
              description="Scales every measure and breakpoint with the text, so the layout still fits."
              checked={state.textScale === "large"}
              onChange={(v) => setTextScale(v ? "large" : "default")}
            />
          </div>
          <div className="p-4">
            <Switch
              label="Focus mode"
              description="Steps the navigation back and removes the atmosphere. ⌘. or Ctrl . toggles it from anywhere."
              checked={state.focus}
              onChange={setFocus}
            />
          </div>
        </Plate>
      </section>

      <section aria-labelledby="data-heading">
        <SectionHeader
          id="data-heading"
          title="Prototype data"
          description="Everything you write, decide or answer is kept in this browser only. Nothing is sent anywhere."
        />
        <Plate className="p-4">
          {confirm ? (
            <div className="flex flex-wrap items-center gap-3">
              <p className="min-w-0 flex-1 text-body-sm text-ink">
                This clears your decisions, notes, answers and activity. Your display settings stay.
              </p>
              <Button variant="ghost" size="sm" onClick={() => setConfirm(false)}>
                Keep it
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  reset();
                  setConfirm(false);
                }}
              >
                Clear everything
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <p className="min-w-0 flex-1 text-body-sm text-muted">Start again from the sample material.</p>
              <Button variant="secondary" size="sm" icon={RotateCcw} onClick={() => setConfirm(true)}>
                Reset prototype data
              </Button>
            </div>
          )}
        </Plate>
      </section>

      <section aria-labelledby="about-heading">
        <SectionHeader id="about-heading" title="What is simulated" />
        <Plate className="space-y-3 p-5 text-body-sm text-muted">
          <p>
            <span className="font-medium text-ink">Gnostiri's work is scripted.</span> Every answer, summary, mark and proposal comes from
            sample material written for this prototype. The steps, the delays, the citations and the failure states are real; the
            intelligence behind them is not.
          </p>
          <p>
            <span className="font-medium text-ink">No audio is recorded.</span> The lecture player runs a clock over a sample transcript.
          </p>
          <p>
            <span className="font-medium text-ink">Uploads are simulated.</span> “Add a PDF” runs the ingest pipeline on a sample file.
          </p>
          <p>
            <span className="font-medium text-ink">Challenges stay here.</span> A challenge to a mark is recorded in this browser. In the
            product it goes to a human marker.
          </p>
        </Plate>
      </section>
    </div>
  );
}
