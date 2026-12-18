import { ArrowRight } from "lucide-react";
import { Button, PlateLink } from "../components/ui";
import { CAPABILITIES, DIVISIONS, GROUPS } from "../data/registry";
import { USER } from "../data/user";
import { usePageTitle } from "../lib/router";
import { useStore } from "../lib/store";
import { DIVISION_ICON } from "../components/shell/nav";

/* ─────────────────────────────────────────────────────────────────────────────
   FRONT DOOR
   One account, three divisions. The page says what Gnostiri is in one sentence
   and gets out of the way. No feed, no tiles: a choice, and a way back to
   wherever the student was.
   ──────────────────────────────────────────────────────────────────────────── */

export function FrontDoor() {
  usePageTitle("Choose a division");
  const { state } = useStore();
  const last = DIVISIONS.find((d) => d.id === state.lastDest);

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-8 @tablet:mb-12">
        <h1 className="text-scholar-xl text-ink">
          Gnostiri is one place to understand, capture, create, prove and connect what you are learning.
        </h1>
        <p className="mt-4 max-w-measure text-body text-muted">
          Nine workspaces share one intelligence. It reads what you read, remembers what you forget, and shows its working.
        </p>
        {last && (
          <p className="mt-4">
            <Button variant="secondary" to={last.home} iconRight={ArrowRight}>
              Continue in {last.name}
            </Button>
          </p>
        )}
      </header>

      <section aria-labelledby="divisions-heading">
        <h2 id="divisions-heading" className="eyebrow mb-3">
          Choose a division
        </h2>
        <ul className="grid gap-4 @tablet:grid-cols-3">
          {DIVISIONS.map((d) => {
            const Icon = DIVISION_ICON[d.id];
            return (
              <li key={d.id} className="flex">
                <PlateLink
                  to={d.home}
                  className="group flex w-full flex-col p-5 transition-colors hover:border-line-strong"
                  style={{ borderTop: `2px solid rgb(var(${d.token}))` }}
                >
                  <span
                    className="grid h-10 w-10 place-items-center rounded-sm"
                    style={{ background: `rgb(var(${d.token}) / 0.16)`, color: `rgb(var(${d.token}))` }}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 text-display-md text-ink">{d.name}</h3>
                  <p className="mt-1 text-body-sm font-medium text-ink">{d.tagline}</p>
                  <p className="mt-2 flex-1 text-body-sm text-muted">{d.promise}</p>
                  <span className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3 font-mono text-[11px] text-subtle">
                    {d.status()}
                    <ArrowRight className="h-4 w-4 text-muted transition-transform duration-fast group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </PlateLink>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="workspaces-heading" className="mt-10 @tablet:mt-14">
        <h2 id="workspaces-heading" className="eyebrow mb-3">
          The nine workspaces
        </h2>
        <dl className="grid gap-x-8 gap-y-5 @tablet:grid-cols-2 @laptop:grid-cols-3">
          {GROUPS.map((g) => (
            <div key={g.id}>
              <dt className="text-body-sm font-semibold text-ink">{g.label}</dt>
              <dd className="mt-1.5 space-y-2">
                {CAPABILITIES.filter((c) => c.group === g.id).map((c) => (
                  <p key={c.id} className="text-body-sm text-muted">
                    <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                      <c.icon className="h-3.5 w-3.5 text-subtle" aria-hidden />
                      {c.name.university}
                    </span>
                    <span className="block">{c.pattern}</span>
                  </p>
                ))}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-8 text-caption text-subtle">
          Signed in as {USER.name}. This is a design prototype: it runs on sample material and changes nothing in the app.
        </p>
      </section>
    </div>
  );
}
