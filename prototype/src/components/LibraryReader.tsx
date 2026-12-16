import { useEffect, useState } from "react";
import { ArrowLeft, Bookmark, Lock, NotebookPen, Trash2 } from "lucide-react";
import { FORMAT_LABEL, getLibraryItem, libraryByCollection } from "../data/library";
import { Link, usePageTitle } from "../lib/router";
import { useStore } from "../lib/store";
import { cn } from "../lib/utils";
import { Blocks } from "./Blocks";
import { Textarea } from "./controls";
import { useToast } from "./overlay";
import { tutorAsk } from "./tutor/bus";
import { Badge, Button, EmptyState, IconButton } from "./ui";

/* ─────────────────────────────────────────────────────────────────────────────
   LIBRARY READER
   Open items open in full, with their table of contents and a notes panel.
   Licensed items show what the library holds and a request flow instead of a
   dead end.
   ──────────────────────────────────────────────────────────────────────────── */

export function LibraryReader({ id, backTo, backLabel }: { id: string; backTo: string; backLabel: string }) {
  const item = getLibraryItem(id);
  const { state, toggle, markRead, addNote, removeNote, setTutor } = useStore();
  const toast = useToast();
  const [note, setNote] = useState("");
  usePageTitle(item ? item.title : "Not found");

  useEffect(() => {
    if (item) markRead(item.id);
    // markRead is stable enough for this purpose: it only records the last item opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id]);

  if (!item) {
    return (
      <EmptyState
        title="That item is not on the shelf"
        description="The link may be old, or the item may have been moved to another collection."
        action={
          <Button to={backTo} variant="secondary">
            {backLabel}
          </Button>
        }
      />
    );
  }

  const saved = state.saved.includes(item.id);
  const requested = state.requested.includes(item.id);
  const notes = state.notes.filter((n) => n.source === item.title);
  const related = libraryByCollection(item.collection)
    .filter((other) => other.id !== item.id && (other.course === item.course || other.subject === item.subject))
    .slice(0, 3);

  return (
    <div>
      <Link to={backTo} className="mb-4 inline-flex min-h-[36px] items-center gap-1.5 text-body-sm text-muted transition-colors hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {backLabel}
      </Link>

      <header className="mb-8 max-w-measure">
        <p className="eyebrow mb-2">
          {FORMAT_LABEL[item.format]}
          {item.course ? ` · ${item.course}` : ""} · {item.length}
        </p>
        <h1 className="text-display-lg text-ink">{item.title}</h1>
        <p className="mt-2 text-body text-muted">
          {item.author} · {item.year}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge tone={item.open ? "success" : "neutral"}>{item.open ? "Open access" : "Licensed"}</Badge>
          <Badge>{item.license}</Badge>
          {state.read.includes(item.id) && <Badge tone="accent">Opened</Badge>}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button
            variant="gold"
            size="sm"
            onClick={() => {
              setTutor(true);
              tutorAsk(item.open ? "Summarise this text" : "Explain the key idea");
            }}
          >
            Ask the Tutor about this
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={saved} onClick={() => toggle("saved", item.id, saved ? "Removed from saved" : "Saved")}>
            <Bookmark className="h-4 w-4" aria-hidden />
            {saved ? "Saved" : "Save"}
          </Button>
        </div>
      </header>

      <div className="grid gap-10 @laptop:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 max-w-measure">
          <p className="mb-6 text-body-lg text-muted">{item.blurb}</p>

          {item.open ? (
            <>
              <p className="mb-6 rounded-sm border border-line bg-surface-2 px-3 py-2 text-caption text-muted">
                Sample text written for this prototype. The catalogue entry names a real, widely used work.
              </p>
              <Blocks blocks={item.excerpt ?? []} />
            </>
          ) : (
            <section className="plate p-5" aria-labelledby="licensed">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface-2 text-muted">
                  <Lock className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h2 id="licensed" className="text-title text-ink">
                    This one is on the shelf, not on the screen
                  </h2>
                  <p className="mt-1 text-body-sm text-muted">
                    The library holds {item.length} under a licence that does not allow the full text to be shown here. Ask for it and the
                    department librarian will share the copy for your course.
                  </p>
                  <Button
                    className="mt-4"
                    variant={requested ? "secondary" : "primary"}
                    aria-pressed={requested}
                    onClick={() => {
                      toggle("requested", item.id);
                      toast(requested ? "Request withdrawn" : "Request sent to the librarian", requested ? "info" : "success");
                    }}
                  >
                    {requested ? "Request sent" : "Request access"}
                  </Button>
                </div>
              </div>
            </section>
          )}

          <section className="mt-10" aria-labelledby="notes">
            <h2 id="notes" className="mb-1 text-title text-ink">
              Your notes
            </h2>
            <p className="mb-4 text-body-sm text-muted">Notes are private to you and stay with this item.</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!note.trim()) return;
                addNote(note.trim(), item.title);
                setNote("");
                toast("Note saved", "success");
              }}
            >
              <Textarea
                label="Add a note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="What stood out? What do you still need to check?"
                rows={3}
              />
              <Button type="submit" size="sm" className="mt-2" disabled={!note.trim()}>
                <NotebookPen className="h-4 w-4" aria-hidden />
                Save note
              </Button>
            </form>
            {notes.length > 0 && (
              <ul className="mt-4 space-y-2">
                {notes.map((n) => (
                  <li key={n.id} className="flex items-start gap-3 rounded-sm border border-line bg-surface p-3">
                    <p className="min-w-0 flex-1 text-body-sm text-ink">{n.text}</p>
                    <span className="shrink-0 font-mono text-[11px] text-subtle">{n.at}</span>
                    <IconButton label="Delete note" size="sm" onClick={() => removeNote(n.id)}>
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </IconButton>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="min-w-0 space-y-4">
          <section className="plate p-4" aria-labelledby="toc">
            <h2 id="toc" className="eyebrow mb-3">
              Contents
            </h2>
            <ol className="space-y-1.5">
              {item.toc.map((entry, i) => (
                <li key={entry} className="flex gap-2.5 text-body-sm text-muted">
                  <span className="font-mono text-[11px] text-subtle">{String(i + 1).padStart(2, "0")}</span>
                  <span>{entry}</span>
                </li>
              ))}
            </ol>
          </section>

          {related.length > 0 && (
            <section className="plate p-4" aria-labelledby="related">
              <h2 id="related" className="eyebrow mb-3">
                Related
              </h2>
              <ul className="space-y-2">
                {related.map((other) => (
                  <li key={other.id}>
                    <Link
                      to={`/${other.collection}/library/${other.id}`}
                      className={cn("block rounded-xs px-2 py-2 text-body-sm text-muted transition-colors hover:bg-wash-hover hover:text-ink")}
                    >
                      <span className="block font-medium text-ink">{other.title}</span>
                      <span className="text-caption text-subtle">
                        {FORMAT_LABEL[other.format]} · {other.length}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
