import { useState } from "react";
import { Network, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Byline } from "../../components/ai/Cite";
import { Diff, Proposal, useDecision } from "../../components/ai/Proposal";
import { Textarea } from "../../components/controls";
import { DataStates, EmptyState } from "../../components/DataStates";
import { Inline } from "../../components/Inline";
import { Badge, Button, IconButton, Plate } from "../../components/ui";
import { NoSample, Split, WorkspaceHeader, useWorkspaceContext } from "../../components/workspace/Workspace";
import { GRAPHS, nodeById } from "../../data/knowledge";
import { NOTES } from "../../data/notes";
import { capPath, capabilityById } from "../../data/registry";
import type { DestId, NoteCard, NoteDoc } from "../../data/types";
import { announce } from "../../lib/a11y";
import { NODE_STATE } from "../../lib/knowledge";
import { usePageTitle } from "../../lib/router";
import { useStore } from "../../lib/store";
import { cn } from "../../lib/utils";

/* ─────────────────────────────────────────────────────────────────────────────
   INTELLIGENT NOTES — your words, and a proposal about them
   The notes are the student's, and they stay the student's. Gnostiri proposes
   structure (headings), links to the map, gaps it noticed, and review cards.
   Each proposal is accepted or declined on its own, and every one can be
   undone. Nothing Gnostiri suggests is ever written into the student's own
   lines: a suggested line is added as its own line, in Gnostiri's typeface,
   and can be removed.
   ──────────────────────────────────────────────────────────────────────────── */

export function NotesWorkspace({ dest }: { dest: DestId }) {
  const note = NOTES[dest];
  const ws = useWorkspaceContext(dest, "notes");
  usePageTitle(capabilityById("notes").name[dest]);
  return (
    <>
      <WorkspaceHeader
        dest={dest}
        cap="notes"
        context={ws.context}
        contexts={ws.contexts}
        onContext={ws.setContext}
        sampleId={ws.sample.id}
        meta={ws.hasSample ? <Badge tone="neutral">{note.origin}</Badge> : undefined}
      />
      {ws.hasSample ? (
        <Notebook key={note.id} dest={dest} note={note} />
      ) : (
        <NoSample dest={dest} cap="notes" context={ws.context} sample={ws.sample} onSwitch={ws.setContext} />
      )}
    </>
  );
}

function Notebook({ dest, note }: { dest: DestId; note: NoteDoc }) {
  const { state, update, log } = useStore();
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [newLine, setNewLine] = useState("");
  const [pane, setPane] = useState("notes");

  const lines = state.noteLines[note.id] ?? note.lines;
  const changed = state.noteLines[note.id] !== undefined;
  const accepted = (id: string) => state.decisions[`${note.id}:${id}`] === "accepted";
  const groups = note.proposal.groups.filter((g) => accepted(g.id));
  const added = note.proposal.gaps.filter((g) => accepted(g.id));
  const grouped = new Set(groups.flatMap((g) => g.lines));
  const linked = note.proposal.links.filter((l) => accepted(l.id));

  const setLines = (fn: (l: string[]) => string[]) =>
    update((s) => ({ ...s, noteLines: { ...s.noteLines, [note.id]: fn(s.noteLines[note.id] ?? note.lines) } }));

  const saveLine = (i: number) => {
    const text = draft.trim();
    if (!text) return;
    setLines((l) => l.map((x, j) => (j === i ? text : x)));
    setEditIndex(null);
  };

  const addLine = () => {
    const text = newLine.trim();
    if (!text) return;
    setLines((l) => [...l, text]);
    setNewLine("");
    announce("Line added.");
  };

  const removeGap = (id: string) => update((s) => ({ ...s, decisions: { ...s.decisions, [`${note.id}:${id}`]: "rejected" } }));

  // Rows: headings before the first line of each accepted group, then the lines.
  const rows: { kind: "heading" | "line" | "other"; text: string; index?: number }[] = [];
  const seen = new Set<string>();
  lines.forEach((text, i) => {
    for (const g of groups) {
      if (!seen.has(g.id) && g.lines.includes(i)) {
        seen.add(g.id);
        rows.push({ kind: "heading", text: g.heading });
      }
    }
    rows.push({ kind: "line", text, index: i });
  });
  const loose = lines.length - lines.filter((_, i) => grouped.has(i)).length;

  const notePane = (
    <div className="space-y-4">
      <Plate className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-display-md text-ink">{note.title}</h2>
            <p className="mt-1 text-body-sm text-muted">
              {lines.length} lines · {groups.length} heading{groups.length === 1 ? "" : "s"} accepted · {added.length} suggested line
              {added.length === 1 ? "" : "s"} added
            </p>
          </div>
          {changed && (
            <Button
              size="sm"
              variant="ghost"
              icon={RotateCcw}
              onClick={() => update((s) => ({ ...s, noteLines: { ...s.noteLines, [note.id]: note.lines } }))}
            >
              Restore the original
            </Button>
          )}
        </div>

        {changed && groups.length === 0 && (
          <p className="mt-3 rounded-sm border border-line bg-bg px-3.5 py-2.5 text-caption text-muted">
            You have changed your notes since Gnostiri read them. Its proposal was made for the earlier version: read it again
            before accepting.
          </p>
        )}

        <div className="mt-4 space-y-1">
          {rows.map((r, i) =>
            r.kind === "heading" ? (
              <h3 key={`h${i}`} className="eyebrow pt-3 text-ink first:pt-0">
                <Inline text={r.text} />
              </h3>
            ) : (
              <div key={`l${r.index}`} className="group flex items-start gap-2">
                {editIndex === r.index ? (
                  <div className="min-w-0 flex-1">
                    <Textarea label={`Line ${r.index! + 1}`} rows={2} value={draft} onChange={(e) => setDraft(e.target.value)} />
                    <div className="mt-1.5 flex gap-2">
                      <Button size="sm" onClick={() => saveLine(r.index!)}>
                        Save
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditIndex(null)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="min-w-0 flex-1 text-body text-ink"><Inline text={r.text} /></p>
                    <IconButton
                      label={`Edit line ${r.index! + 1}`}
                      size="sm"
                      onClick={() => {
                        setEditIndex(r.index!);
                        setDraft(r.text);
                      }}
                    >
                      <Pencil className="h-4 w-4" aria-hidden />
                    </IconButton>
                    <IconButton
                      label={`Delete line ${r.index! + 1}`}
                      size="sm"
                      onClick={() => setLines((l) => l.filter((_, j) => j !== r.index))}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </IconButton>
                  </>
                )}
              </div>
            ),
          )}
          {groups.length > 0 && loose > 0 && (
            <p className="pt-2 text-caption text-subtle">
              {loose} line{loose === 1 ? " is" : "s are"} not under a heading yet.
            </p>
          )}
        </div>

        {added.length > 0 && (
          <div className="mt-5 space-y-2 border-t border-line pt-4">
            <p className="eyebrow">Added from a suggestion</p>
            {added.map((g) => (
              <div key={g.id} className="ai-edge flex items-start gap-2 bg-gold/5 py-1 pl-3 pr-1">
                <p className="scholar-sm min-w-0 flex-1"><Inline text={g.suggest} /></p>
                <IconButton label="Remove this suggested line" size="sm" onClick={() => removeGap(g.id)}>
                  <Trash2 className="h-4 w-4" aria-hidden />
                </IconButton>
              </div>
            ))}
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2 border-t border-line pt-4 @tablet:flex-row">
          <input
            type="text"
            value={newLine}
            onChange={(e) => setNewLine(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addLine();
              }
            }}
            placeholder="Add a line…"
            aria-label="Add a line to your notes"
            className="h-control-md min-h-[44px] min-w-0 flex-1 rounded-sm border border-line-input bg-surface-2 px-3.5 text-body text-ink placeholder:text-placeholder"
          />
          <Button variant="secondary" icon={Plus} onClick={addLine} disabled={!newLine.trim()}>
            Add line
          </Button>
        </div>
      </Plate>
    </div>
  );

  const proposalPane = (
    <div className="space-y-4">
      <div className="ai-surface p-4">
        <Byline>read your {note.lines.length} lines</Byline>
        <p className="scholar-sm mt-2"><Inline text={note.proposal.summary} /></p>
      </div>

      <section aria-labelledby="prop-groups" className="space-y-3">
        <h3 id="prop-groups" className="eyebrow">
          Structure
        </h3>
        {note.proposal.groups.map((g) => (
          <Proposal
            key={g.id}
            id={`${note.id}:${g.id}`}
            title={`Add the heading “${g.heading}”`}
            next="Adds a heading above your lines. Your words are not changed."
            onAccept={() => log({ dest, cap: "notes", title: `Added the heading “${g.heading}”`, detail: note.title, to: capPath(dest, "notes") })}
          >
            <p className="text-body-sm text-muted"><Inline text={g.why} /></p>
            <Diff
              className="mt-2"
              lines={[
                { kind: "add", text: <span className="font-medium">{g.heading}</span> },
                ...g.lines
                  .filter((i) => lines[i] !== undefined)
                  .slice(0, 2)
                  .map((i) => ({ kind: "same" as const, text: <Inline text={lines[i]} /> })),
                ...(g.lines.length > 2 ? [{ kind: "same" as const, text: `…and ${g.lines.length - 2} more of your lines` }] : []),
              ]}
            />
          </Proposal>
        ))}
      </section>

      <section aria-labelledby="prop-links" className="space-y-3">
        <h3 id="prop-links" className="eyebrow">
          Links to your map
        </h3>
        {note.proposal.links.map((l) => {
          const node = nodeById(GRAPHS[dest], l.nodeId);
          return (
            <Proposal
              key={l.id}
              id={`${note.id}:${l.id}`}
              title={`Link these notes to ${l.label}`}
              next="Adds a link on your map, so these notes count as evidence for it."
              acceptLabel="Link"
              onAccept={() => log({ dest, cap: "notes", title: `Linked notes to ${l.label}`, detail: note.title, to: `${capPath(dest, "knowledge")}?node=${l.nodeId}` })}
            >
              <p className="text-body-sm text-muted"><Inline text={l.why} /></p>
              {node && (
                <p className="mt-2 text-caption text-subtle">
                  On your map: {node.label} · {NODE_STATE[node.state].label}
                </p>
              )}
            </Proposal>
          );
        })}
      </section>

      <section aria-labelledby="prop-gaps" className="space-y-3">
        <h3 id="prop-gaps" className="eyebrow">
          Gaps
        </h3>
        {note.proposal.gaps.map((g) => (
          <Proposal
            key={g.id}
            id={`${note.id}:${g.id}`}
            title="Add a line you are missing"
            next="Adds one line to your notes, marked as Gnostiri's words. You can remove it."
            acceptLabel="Add the line"
          >
            <p className="text-body-sm text-muted"><Inline text={g.text} /></p>
            <Diff className="mt-2" lines={[{ kind: "add", text: <span className="font-scholar"><Inline text={g.suggest} /></span> }]} />
          </Proposal>
        ))}
      </section>
    </div>
  );

  const cardsPane = (
    <div className="space-y-4">
      <section aria-labelledby="card-proposals" className="space-y-3">
        <h3 id="card-proposals" className="eyebrow">
          Review cards
        </h3>
        {note.proposal.cards.map((c) => (
          <CardProposal key={c.id} noteId={note.id} card={c} />
        ))}
      </section>
      <Deck note={note} />
    </div>
  );

  const mapPane = (
    <div className="space-y-3">
      <p className="text-body-sm text-muted">
        These notes are evidence for {note.proposal.links.length} concepts on your map. Linking them makes the map's picture of
        what you know more accurate.
      </p>
      {note.proposal.links.map((l) => {
        const node = nodeById(GRAPHS[dest], l.nodeId);
        if (!node) return null;
        const on = linked.some((x) => x.id === l.id);
        return (
          <Plate key={l.id} className="p-4">
            <p className="text-title text-ink">{node.label}</p>
            <p className="mt-1 text-body-sm text-muted"><Inline text={node.blurb} /></p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge tone={on ? "success" : "neutral"}>{on ? "Linked" : "Not linked yet"}</Badge>
              <Button size="sm" variant="ghost" to={`${capPath(dest, "knowledge")}?node=${node.id}`} icon={Network}>
                Open on the map
              </Button>
            </div>
          </Plate>
        );
      })}
    </div>
  );

  return (
    <DataStates
      empty={
        <EmptyState
          icon={capabilityById("notes").icon}
          title="No notes yet"
          description="Write a few lines. Gnostiri proposes headings, links to your map, the gaps it notices and cards to revise from."
          action={
            <Button onClick={() => setPane("notes")} icon={Plus}>
              Write the first line
            </Button>
          }
        />
      }
    >
      <Split
        label="Notes"
        active={pane}
        onActive={setPane}
        main={{ id: "notes", label: "Your notes", content: notePane }}
        aside={[
          { id: "proposal", label: "Proposal", content: proposalPane },
          { id: "cards", label: "Cards", content: cardsPane },
          { id: "map", label: "Map", content: mapPane },
        ]}
      />
    </DataStates>
  );
}

/* ── A review card as a proposal, editable before it is accepted ─────────── */

function CardProposal({ noteId, card }: { noteId: string; card: NoteCard }) {
  const { state, update } = useStore();
  const { decision, accept } = useDecision(`${noteId}:${card.id}`);
  const edit = state.cardEdits[card.id];
  const front = edit?.front ?? card.front;
  const back = edit?.back ?? card.back;
  const set = (patch: Partial<{ front: string; back: string }>) =>
    update((s) => ({ ...s, cardEdits: { ...s.cardEdits, [card.id]: { front, back, ...patch } } }));

  if (decision) {
    return (
      <Proposal id={`${noteId}:${card.id}`} title={card.front} next="" onUndo={() => update((s) => ({ ...s, deck: s.deck.filter((x) => x !== card.id) }))}>
        <span className="sr-only">Review card</span>
      </Proposal>
    );
  }

  return (
    <div className="ai-surface lens overflow-hidden">
      <div className="px-4 pt-3.5">
        <p className="eyebrow text-gold-text">Gnostiri proposes a card</p>
      </div>
      <div className="space-y-3 px-4 py-3">
        <div>
          <label htmlFor={`${card.id}-front`} className="block text-caption text-subtle">
            Front
          </label>
          <input
            id={`${card.id}-front`}
            type="text"
            value={front}
            onChange={(e) => set({ front: e.target.value })}
            className="mt-1 h-control-md min-h-[44px] w-full rounded-sm border border-line-input bg-surface-2 px-3 text-body-sm text-ink"
          />
        </div>
        <div>
          <label htmlFor={`${card.id}-back`} className="block text-caption text-subtle">
            Back
          </label>
          <input
            id={`${card.id}-back`}
            type="text"
            value={back}
            onChange={(e) => set({ back: e.target.value })}
            className="mt-1 h-control-md min-h-[44px] w-full rounded-sm border border-line-input bg-surface-2 px-3 text-body-sm text-ink"
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-gold/15 px-4 py-3">
        <p className="min-w-0 flex-1 basis-full text-caption text-subtle @tablet:basis-0">Next: adds this card to your review deck. Edit it first if you like.</p>
        <Button
          size="sm"
          onClick={() => {
            accept("Card added to your deck.");
            update((s) => ({ ...s, deck: s.deck.includes(card.id) ? s.deck : [...s.deck, card.id] }));
          }}
        >
          Add to deck
        </Button>
      </div>
    </div>
  );
}

/* ── The deck, and a way to go through it ────────────────────────────────── */

function Deck({ note }: { note: NoteDoc }) {
  const { state } = useStore();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const cards = note.proposal.cards.filter((c) => state.deck.includes(c.id));

  if (cards.length === 0) {
    return (
      <Plate variant="quiet" className="p-4">
        <h3 className="eyebrow">Your deck</h3>
        <p className="mt-2 text-body-sm text-muted">Empty. Accept a card above and it appears here, ready to go through.</p>
      </Plate>
    );
  }

  const card = cards[index % cards.length];
  const edit = state.cardEdits[card.id];
  const front = edit?.front ?? card.front;
  const back = edit?.back ?? card.back;

  return (
    <Plate className="p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="eyebrow">Your deck</h3>
        <span className="font-mono text-caption text-subtle">
          {(index % cards.length) + 1} / {cards.length}
        </span>
      </div>
      <p className={cn("mt-3 min-h-[4.5rem] text-body text-ink", flipped && "scholar-sm")} aria-live="polite">
        {flipped ? <Inline text={back} /> : <Inline text={front} />}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant={flipped ? "secondary" : "primary"} onClick={() => setFlipped(!flipped)}>
          {flipped ? "Show the question" : "Show the answer"}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setIndex((i) => i + 1);
            setFlipped(false);
          }}
        >
          Next card
        </Button>
      </div>
    </Plate>
  );
}
