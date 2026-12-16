import { useState } from "react";
import { Trash2 } from "lucide-react";
import { USER } from "../data/user";
import { usePageTitle } from "../lib/router";
import { useStore, type DataState, type TextScale, type Theme } from "../lib/store";
import { Segmented, Switch } from "../components/controls";
import { Dialog, useToast } from "../components/overlay";
import { useCrumb } from "../components/shell/AppShell";
import { Badge, Button, IconButton, SectionHeader } from "../components/ui";

/* ── Settings ────────────────────────────────────────────────────────────── */

export function Settings() {
  usePageTitle("Settings");
  useCrumb("Settings");
  const { state, setTheme, setMotion, setLite, setTextScale, setDataState, removeNote, reset } = useStore();
  const toast = useToast();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="mx-auto max-w-measure">
      <header className="mb-6 @tablet:mb-8">
        <p className="eyebrow mb-2">Gnostiri</p>
        <h1 className="text-display-lg text-ink">Settings</h1>
        <p className="mt-2 text-body text-muted">Appearance, accessibility and the data this prototype keeps on your device.</p>
      </header>

      <section className="mb-10" aria-labelledby="appearance">
        <SectionHeader id="appearance" title="Appearance" description="Changes apply at once and are remembered." />
        <div className="plate space-y-6 p-5">
          <div>
            <p className="mb-2 text-body text-ink" id="theme-label">
              Theme
            </p>
            <Segmented<Theme>
              label="Theme"
              value={state.theme}
              onChange={setTheme}
              items={[
                { value: "dark", label: "Night Scholar" },
                { value: "light", label: "Paper" },
              ]}
            />
          </div>
          <div>
            <p className="mb-2 text-body text-ink">Text size</p>
            <Segmented<TextScale>
              label="Text size"
              value={state.textScale}
              onChange={setTextScale}
              items={[
                { value: "default", label: "Default" },
                { value: "large", label: "Large" },
              ]}
            />
            <p className="mt-2 text-caption text-subtle">
              Large text scales every measure, including the breakpoints, so the layout adapts rather than reflowing badly.
            </p>
          </div>
          <Switch
            checked={state.motion === "reduce"}
            onChange={(on) => setMotion(on ? "reduce" : "auto")}
            label="Reduce motion"
            description="Stops transitions, streaming text and sliding panels. Follows your system setting by default."
          />
          <Switch
            checked={state.lite}
            onChange={setLite}
            label="Lite mode"
            description="Removes the background atmosphere, blur and glow. Useful on older devices and for concentration."
          />
        </div>
      </section>

      <section className="mb-10" aria-labelledby="account">
        <SectionHeader id="account" title="Account" description="One account, three lanes." />
        <div className="plate divide-y divide-line">
          <div className="p-5">
            <p className="text-body font-medium text-ink">{USER.name}</p>
            <p className="text-body-sm text-muted">{USER.email}</p>
          </div>
          <div className="grid gap-4 p-5 @tablet:grid-cols-3">
            <div>
              <p className="eyebrow">University</p>
              <p className="mt-1 text-body-sm text-ink">
                {USER.university.level} {USER.university.department}
              </p>
              <p className="text-caption text-subtle">
                {USER.university.semester} · week {USER.university.week}
              </p>
            </div>
            <div>
              <p className="eyebrow">High School</p>
              <p className="mt-1 text-body-sm text-ink">
                {USER.highschool.klass} {USER.highschool.track}
              </p>
              <p className="text-caption text-subtle">
                {USER.highschool.exam} · {USER.highschool.target}
              </p>
            </div>
            <div>
              <p className="eyebrow">Discovery</p>
              <p className="mt-1 text-body-sm text-ink">Member</p>
              <p className="text-caption text-subtle">Since {USER.discovery.memberSince}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mb-10" aria-labelledby="notes">
        <SectionHeader id="notes" title="Notes" description={`${state.notes.length} saved from the library.`} />
        {state.notes.length === 0 ? (
          <p className="text-body-sm text-muted">No notes yet. Open any library item and write one.</p>
        ) : (
          <ul className="space-y-2">
            {state.notes.map((note) => (
              <li key={note.id} className="plate flex items-start gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-body-sm text-ink">{note.text}</p>
                  <p className="mt-1 text-caption text-subtle">
                    {note.source} · {note.at}
                  </p>
                </div>
                <IconButton label="Delete note" size="sm" onClick={() => removeNote(note.id)}>
                  <Trash2 className="h-4 w-4" aria-hidden />
                </IconButton>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="prototype">
        <SectionHeader id="prototype" title="Prototype controls" description="For review only. These do not exist in the product." />
        <div className="plate space-y-6 p-5">
          <div>
            <p className="mb-2 text-body text-ink">Data state</p>
            <Segmented<DataState>
              label="Data state"
              value={state.dataState}
              onChange={setDataState}
              items={[
                { value: "normal", label: "Normal" },
                { value: "loading", label: "Loading" },
                { value: "empty", label: "Empty" },
                { value: "error", label: "Error" },
              ]}
            />
            <p className="mt-2 text-caption text-subtle">Forces every data surface into that state, so each can be reviewed without a broken network.</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-body text-ink">Reset prototype data</p>
              <p className="text-body-sm text-muted">Clears saved items, progress, notes and league points on this device.</p>
            </div>
            <Button variant="danger" size="sm" onClick={() => setConfirmReset(true)}>
              Reset
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge>{state.points} league points</Badge>
            <Badge>{state.completed.length} lessons completed</Badge>
            <Badge>{state.saved.length} saved</Badge>
            <Badge>{state.flagged.length} flagged</Badge>
          </div>
        </div>
      </section>

      {confirmReset && (
        <Dialog
          title="Reset prototype data?"
          description="Your theme and accessibility settings are kept. Everything else returns to its starting state."
          onClose={() => setConfirmReset(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirmReset(false)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  reset();
                  setConfirmReset(false);
                  toast("Prototype data reset", "info");
                }}
              >
                Reset everything
              </Button>
            </>
          }
        >
          <p className="text-body-sm text-muted">This cannot be undone.</p>
        </Dialog>
      )}
    </div>
  );
}
