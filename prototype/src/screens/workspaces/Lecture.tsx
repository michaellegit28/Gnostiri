import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Bookmark, CircleHelp, Flag, FlaskConical, Lightbulb, Pause, Pencil, Play, Star, Trash2, type LucideIcon } from "lucide-react";
import { Byline } from "../../components/ai/Cite";
import { SearchField, Segmented, Textarea } from "../../components/controls";
import { DataStates, EmptyState } from "../../components/DataStates";
import { Inline } from "../../components/Inline";
import { Badge, Button, Chip, IconButton, Plate } from "../../components/ui";
import { NoSample, Split, WorkspaceHeader, useWorkspaceContext } from "../../components/workspace/Workspace";
import { TRANSCRIPTS } from "../../data/lecture";
import { capPath, capabilityById } from "../../data/registry";
import type { DestId, MomentKind, Transcript } from "../../data/types";
import { announce } from "../../lib/a11y";
import { usePageTitle } from "../../lib/router";
import { useStore } from "../../lib/store";
import { cn, fmtClock } from "../../lib/utils";

/* ─────────────────────────────────────────────────────────────────────────────
   LECTURE TRANSCRIPTION — the recording, and what was said
   The transcript follows the clock. Gnostiri marks the moments and writes the
   notes, but the student owns the record: any line can be corrected, and a
   correction flows through to every note that was written from that line.
   ──────────────────────────────────────────────────────────────────────────── */

const KIND: Record<MomentKind, { label: string; icon: LucideIcon }> = {
  definition: { label: "Definition", icon: BookOpen },
  question: { label: "Question", icon: CircleHelp },
  example: { label: "Example", icon: FlaskConical },
  decision: { label: "Decision", icon: Flag },
  emphasis: { label: "Emphasis", icon: Star },
  insight: { label: "Insight", icon: Lightbulb },
  mine: { label: "Yours", icon: Bookmark },
};

const SPEEDS = [
  { value: "1", label: "1×" },
  { value: "1.25", label: "1.25×" },
  { value: "1.5", label: "1.5×" },
  { value: "2", label: "2×" },
];

export function LectureWorkspace({ dest }: { dest: DestId }) {
  const transcript = TRANSCRIPTS[dest];
  const ws = useWorkspaceContext(dest, "lecture");
  usePageTitle(capabilityById("lecture").name[dest]);
  return (
    <>
      <WorkspaceHeader
        dest={dest}
        cap="lecture"
        context={ws.context}
        contexts={ws.contexts}
        onContext={ws.setContext}
        sampleId={ws.sample.id}
        meta={
          ws.hasSample ? (
            <>
              <Badge tone="neutral">{transcript.meta}</Badge>
              <Badge tone="neutral">{transcript.origin}</Badge>
            </>
          ) : undefined
        }
      />
      {ws.hasSample ? (
        <Studio key={transcript.id} dest={dest} transcript={transcript} />
      ) : (
        <NoSample dest={dest} cap="lecture" context={ws.context} sample={ws.sample} onSwitch={ws.setContext} />
      )}
    </>
  );
}

function Studio({ dest, transcript }: { dest: DestId; transcript: Transcript }) {
  const { state, update, log } = useStore();
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<MomentKind | null>(null);
  const [editLine, setEditLine] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [original, setOriginal] = useState<string | null>(null);
  const [editNote, setEditNote] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [marking, setMarking] = useState(false);
  const [markText, setMarkText] = useState("");
  const [pane, setPane] = useState("transcript");
  const lineRefs = useRef<Record<string, HTMLLIElement | null>>({});

  const textOf = (id: string, fallback: string) => state.lineEdits[id] ?? fallback;
  const moments = [...transcript.moments, ...(state.myMoments[transcript.id] ?? [])].sort((a, b) => a.t - b.t);
  const kinds = Array.from(new Set(moments.map((m) => m.kind)));

  const activeId = useMemo(() => {
    let id = transcript.lines[0].id;
    for (const l of transcript.lines) if (l.t <= time) id = l.id;
    return id;
  }, [time, transcript.lines]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setTime((t) => Math.min(transcript.duration, t + 0.25 * speed)), 250);
    return () => window.clearInterval(id);
  }, [playing, speed, transcript.duration]);

  useEffect(() => {
    if (time >= transcript.duration) setPlaying(false);
  }, [time, transcript.duration]);

  useEffect(() => {
    if (playing) lineRefs.current[activeId]?.scrollIntoView({ block: "nearest" });
  }, [activeId, playing]);

  const seek = (t: number) => setTime(Math.max(0, Math.min(transcript.duration, t)));
  const speaker = (id: string) => transcript.speakers.find((s) => s.id === id) ?? { id, name: id, role: "" };

  const saveLine = (id: string) => {
    const text = draft.trim();
    update((s) => ({ ...s, lineEdits: { ...s.lineEdits, [id]: text } }));
    setEditLine(null);
    log({ dest, cap: "lecture", title: "You corrected a line", detail: transcript.title, to: capPath(dest, "lecture") });
    announce("Line corrected. Any note written from this line is marked for review.");
  };

  const addMoment = () => {
    const text = markText.trim();
    if (!text) return;
    update((s) => ({
      ...s,
      myMoments: { ...s.myMoments, [transcript.id]: [...(s.myMoments[transcript.id] ?? []), { id: `mine-${Date.now()}`, t: Math.floor(time), kind: "mine", text }] },
    }));
    setMarkText("");
    setMarking(false);
    announce(`Moment marked at ${fmtClock(time)}.`);
  };

  const removeMoment = (id: string) =>
    update((s) => ({ ...s, myMoments: { ...s.myMoments, [transcript.id]: (s.myMoments[transcript.id] ?? []).filter((m) => m.id !== id) } }));

  const saveNote = (id: string) => {
    update((s) => ({ ...s, lectureNotes: { ...s.lectureNotes, [id]: noteDraft.trim() } }));
    setEditNote(null);
    announce("Note updated.");
  };

  const q = query.trim().toLowerCase();
  const lines = q
    ? transcript.lines.filter((l) => `${textOf(l.id, l.text)} ${speaker(l.speaker).name}`.toLowerCase().includes(q))
    : transcript.lines;

  const player = (
    <Plate className="p-4">
      <div className="flex flex-wrap items-center gap-3">
        <IconButton label={playing ? "Pause" : "Play"} variant="primary" onClick={() => setPlaying(!playing)}>
          {playing ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
        </IconButton>
        <p className="shrink-0 font-mono text-caption text-ink">
          {fmtClock(time)} <span className="text-subtle">/ {fmtClock(transcript.duration)}</span>
        </p>
        <input
          type="range"
          min={0}
          max={transcript.duration}
          step={1}
          value={Math.floor(time)}
          onChange={(e) => seek(Number(e.target.value))}
          aria-label="Seek"
          style={{ accentColor: "rgb(var(--accent))" }}
          className="h-11 min-w-[8rem] flex-1"
        />
        <Segmented items={SPEEDS} value={String(speed)} onChange={(v) => setSpeed(Number(v))} label="Playback speed" />
      </div>

      <div className="relative mt-1 h-11" role="group" aria-label="Marked moments">
        {moments.map((m) => {
          const K = KIND[m.kind];
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => seek(m.t)}
              aria-label={`${K.label} at ${fmtClock(m.t)}: ${m.text}`}
              title={`${K.label} · ${fmtClock(m.t)}`}
              style={{ left: `clamp(22px, ${(m.t / transcript.duration) * 100}%, calc(100% - 22px))` }}
              className={cn(
                "absolute top-0 grid h-11 w-11 -translate-x-1/2 place-items-center rounded-full text-subtle transition-colors hover:bg-wash-hover hover:text-ink",
                m.kind === "mine" && "text-gold",
              )}
            >
              <K.icon className="h-3.5 w-3.5" aria-hidden />
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-line pt-3">
        <p className="min-w-0 flex-1 text-caption text-subtle">
          Sample recording: there is no audio file, so the player runs a clock over the transcript.
        </p>
        <Button size="sm" variant="secondary" icon={Bookmark} onClick={() => setMarking(!marking)}>
          Mark this moment
        </Button>
      </div>

      {marking && (
        <div className="mt-3 flex flex-col gap-2 @tablet:flex-row">
          <input
            type="text"
            value={markText}
            onChange={(e) => setMarkText(e.target.value)}
            placeholder={`What is worth remembering at ${fmtClock(time)}?`}
            aria-label="Your note for this moment"
            autoFocus
            className="h-control-md min-h-[44px] min-w-0 flex-1 rounded-sm border border-line-input bg-surface-2 px-3.5 text-body text-ink"
          />
          <Button size="md" onClick={addMoment} disabled={!markText.trim()}>
            Save moment
          </Button>
        </div>
      )}
    </Plate>
  );

  const transcriptPane = (
    <div className="space-y-4">
      {player}
      <Plate className="p-4">
        <SearchField value={query} onChange={setQuery} placeholder="Search what was said" label="Search the transcript" />
        {lines.length === 0 ? (
          <p className="px-3 py-8 text-center text-body-sm text-muted">Nothing in this transcript matches “{query}”.</p>
        ) : (
          <ol className="mt-3 space-y-1">
            {lines.map((l) => {
              const sp = speaker(l.speaker);
              const corrected = state.lineEdits[l.id] !== undefined;
              const editing = editLine === l.id;
              return (
                <li
                  key={l.id}
                  ref={(el) => {
                    lineRefs.current[l.id] = el;
                  }}
                  className={cn("rounded-sm px-3 py-2.5 transition-colors", l.id === activeId ? "bg-wash-selected" : "hover:bg-wash-hover")}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => seek(l.t)}
                      aria-label={`Jump to ${fmtClock(l.t)}`}
                      className="mt-0.5 shrink-0 font-mono text-caption text-link hover:underline"
                    >
                      {fmtClock(l.t)}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-caption text-subtle">
                        {sp.name}
                        {sp.role ? ` · ${sp.role}` : ""}
                      </p>
                      {editing ? (
                        <div className="mt-1">
                          <Textarea label="Correct this line" rows={3} value={draft} onChange={(e) => setDraft(e.target.value)} />
                          <div className="mt-2 flex gap-2">
                            <Button size="sm" onClick={() => saveLine(l.id)} disabled={!draft.trim()}>
                              Save correction
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setEditLine(null)}>
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="mt-0.5 text-body text-ink"><Inline text={textOf(l.id, l.text)} /></p>
                          {corrected && (
                            <p className="mt-1 text-caption text-gold-text">
                              Corrected by you.{" "}
                              <button
                                type="button"
                                aria-expanded={original === l.id}
                                onClick={() => setOriginal(original === l.id ? null : l.id)}
                                className="underline"
                              >
                                {original === l.id ? "Hide the original" : "Show the original"}
                              </button>
                            </p>
                          )}
                          {original === l.id && <p className="mt-1 text-body-sm text-subtle line-through"><Inline text={l.text} /></p>}
                        </>
                      )}
                    </div>
                    {!editing && (
                      <IconButton
                        label="Correct this line"
                        size="sm"
                        onClick={() => {
                          setEditLine(l.id);
                          setDraft(textOf(l.id, l.text));
                        }}
                      >
                        <Pencil className="h-4 w-4" aria-hidden />
                      </IconButton>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Plate>
    </div>
  );

  const momentsPane = (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter moments">
        <Chip pressed={kind === null} onClick={() => setKind(null)} count={moments.length}>
          All
        </Chip>
        {kinds.map((k) => (
          <Chip key={k} pressed={kind === k} onClick={() => setKind(kind === k ? null : k)} icon={KIND[k].icon}>
            {KIND[k].label}
          </Chip>
        ))}
      </div>
      <ol className="space-y-2">
        {moments
          .filter((m) => !kind || m.kind === kind)
          .map((m) => {
            const K = KIND[m.kind];
            return (
              <li key={m.id}>
                <Plate className="flex items-start gap-3 p-3.5">
                  <K.icon className={cn("mt-0.5 h-4 w-4 shrink-0", m.kind === "mine" ? "text-gold" : "text-muted")} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="text-caption text-subtle">{K.label}</p>
                    <p className="mt-0.5 text-body-sm text-ink"><Inline text={m.text} /></p>
                    <button type="button" onClick={() => seek(m.t)} className="mt-1 font-mono text-caption text-link hover:underline">
                      {fmtClock(m.t)}
                    </button>
                  </div>
                  {m.kind === "mine" && (
                    <IconButton label="Delete this moment" size="sm" onClick={() => removeMoment(m.id)}>
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </IconButton>
                  )}
                </Plate>
              </li>
            );
          })}
      </ol>
      <p className="text-caption text-subtle">Moments are Gnostiri's marks. Yours are kept with the recording and can be deleted.</p>
    </div>
  );

  const notesPane = (
    <div className="space-y-3">
      <Byline>notes, written from the transcript</Byline>
      {transcript.notes.map((n) => {
        const stale = n.from.some((id) => state.lineEdits[id] !== undefined) && state.lectureNotes[n.id] === undefined;
        const editing = editNote === n.id;
        return (
          <Plate key={n.id} className="p-4">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-body-sm font-semibold text-ink">{n.heading}</h3>
              <button type="button" onClick={() => seek(n.t)} className="shrink-0 font-mono text-caption text-link hover:underline">
                {fmtClock(n.t)}
              </button>
            </div>
            {editing ? (
              <div className="mt-2">
                <Textarea label="Edit this note" rows={4} value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} />
                <div className="mt-2 flex gap-2">
                  <Button size="sm" onClick={() => saveNote(n.id)}>
                    Save
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditNote(null)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <p className="scholar-sm mt-1.5"><Inline text={state.lectureNotes[n.id] ?? n.text} /></p>
            )}
            {stale && !editing && (
              <div className="mt-3 rounded-sm border border-gold/30 bg-gold/5 px-3 py-2">
                <p className="text-caption text-ink">
                  You corrected a line this note was written from. The note has not been changed.
                </p>
                <Button
                  size="sm"
                  variant="ghost"
                  className="mt-1"
                  onClick={() => {
                    setEditNote(n.id);
                    setNoteDraft(state.lectureNotes[n.id] ?? n.text);
                  }}
                >
                  Edit the note
                </Button>
              </div>
            )}
            <div className="mt-2 flex flex-wrap gap-2">
              {n.from.map((id) => {
                const l = transcript.lines.find((x) => x.id === id);
                if (!l) return null;
                return (
                  <button key={id} type="button" onClick={() => seek(l.t)} className="font-mono text-caption text-subtle hover:text-ink hover:underline">
                    from {fmtClock(l.t)}
                  </button>
                );
              })}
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
          icon={capabilityById("lecture").icon}
          title="No recording yet"
          description="Record a class or upload audio, and Gnostiri transcribes it, marks the moments that matter and writes the notes."
        />
      }
    >
      <Split
        label="Lecture"
        active={pane}
        onActive={setPane}
        main={{ id: "transcript", label: "Transcript", content: transcriptPane }}
        aside={[
          { id: "moments", label: "Moments", content: momentsPane },
          { id: "notes", label: "Notes", content: notesPane },
        ]}
      />
    </DataStates>
  );
}
