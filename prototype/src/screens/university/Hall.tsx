import { useState } from "react";
import { Calendar, Timer, Users } from "lucide-react";
import type { Hall as HallType } from "../../data/types";
import { getQuestions } from "../../data/questions";
import { HALLS } from "../../data/university";
import { usePageTitle } from "../../lib/router";
import { useStore } from "../../lib/store";
import { addDays, plural } from "../../lib/utils";
import { DataStates, PageSkeleton } from "../../components/DataStates";
import { useToast } from "../../components/overlay";
import { Sitting } from "../../components/Sitting";
import { Badge, Button, EmptyState, Meridian, type Tone } from "../../components/ui";

/* ── University · Examination Hall ─────────────────────────────────────────
   Halls are scheduled sittings for a course. Registering holds a seat; a live
   hall can be entered and sat under the same timed conditions as a mock.    */

const STATUS: Record<HallType["status"], { label: string; tone: Tone }> = {
  open: { label: "Registration open", tone: "accent" },
  live: { label: "Live now", tone: "success" },
  closed: { label: "Full", tone: "neutral" },
};

export function Hall() {
  usePageTitle("Exam Hall");
  const { state, toggle } = useStore();
  const toast = useToast();
  const [sitting, setSitting] = useState<HallType | null>(null);
  const today = new Date();

  if (sitting) {
    return (
      <Sitting
        title={sitting.title}
        subtitle={`${sitting.course} · ${sitting.durationMin} minutes`}
        questions={getQuestions(sitting.questionIds)}
        seconds={sitting.durationMin * 60}
        onExit={() => setSitting(null)}
        onFinish={(result) => toast(`${result.correct} of ${result.total} correct in ${sitting.course}`, "success")}
        finishLabel="Submit paper"
      />
    );
  }

  return (
    <div className="mx-auto max-w-measure">
      <header className="mb-6 @tablet:mb-8">
        <p className="eyebrow mb-2">University · Examinations</p>
        <h1 className="text-display-lg text-ink">Exam Hall</h1>
        <p className="mt-2 max-w-measure text-body text-muted">
          Sit a paper under examination conditions before the real one. Halls are timed, and every answer is explained afterwards.
        </p>
      </header>

      <DataStates
        loading={<PageSkeleton rows={3} />}
        empty={
          <EmptyState
            icon={Timer}
            title="No halls scheduled"
            description="Your departments have not published a sitting yet. Mocks for your courses appear here."
            action={
              <Button to="/university" variant="secondary">
                Back to Today
              </Button>
            }
          />
        }
      >
        <ul className="space-y-4">
          {HALLS.map((hall) => {
            const status = STATUS[hall.status];
            const registered = state.registered.includes(hall.id);
            const date = addDays(today, hall.inDays);
            const full = hall.taken >= hall.seats;
            return (
              <li key={hall.id}>
                <article className="plate p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="eyebrow">{hall.course}</p>
                      <h2 className="mt-1 text-title text-ink">{hall.title}</h2>
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm text-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-4 w-4" aria-hidden />
                          {hall.status === "live"
                            ? "Live now"
                            : date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) + ` · ${hall.time}`}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Timer className="h-4 w-4" aria-hidden />
                          {plural(hall.durationMin, "minute")}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="h-4 w-4" aria-hidden />
                          {hall.taken} of {hall.seats} seats
                        </span>
                      </p>
                    </div>
                    <Badge tone={status.tone} dot={hall.status === "live"}>
                      {status.label}
                    </Badge>
                  </div>

                  <Meridian value={(hall.taken / hall.seats) * 100} size="sm" className="mt-4" />

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                    {hall.status === "live" && (
                      <Button size="sm" onClick={() => setSitting(hall)}>
                        Enter hall
                      </Button>
                    )}
                    {hall.status === "open" && (
                      <>
                        <Button
                          size="sm"
                          variant={registered ? "secondary" : "primary"}
                          aria-pressed={registered}
                          onClick={() => {
                            toggle("registered", hall.id);
                            toast(registered ? "Registration cancelled" : `Seat held for ${hall.title}`, registered ? "info" : "success");
                          }}
                        >
                          {registered ? "Registered" : "Register"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSitting(hall)}
                        >
                          Try a sample sitting
                        </Button>
                      </>
                    )}
                    {hall.status === "closed" && (
                      <Button size="sm" variant="secondary" disabled>
                        {full ? "Full" : "Closed"}
                      </Button>
                    )}
                    {registered && hall.status === "open" && (
                      <span className="text-caption text-subtle">We will remind you an hour before it starts.</span>
                    )}
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </DataStates>
    </div>
  );
}
