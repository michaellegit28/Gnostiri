/**
 * CBT session builder — shared by POST /api/cbt/session and the /cbt/session
 * server page, so both entry points produce identical papers.
 */
import prisma from "@/lib/db";
import { presetFor, type CbtMode } from "./config";
import { boardSubjects, sampleSubjectQuestions, type CbtSessionPaper } from "./data";

export type BuildResult = { ok: true; paper: CbtSessionPaper } | { ok: false; error: string; status: number };

export async function buildCbtSession(
  boardCode: string,
  mode: CbtMode,
  subjects: string[] = [],
  count?: number,
  minutesOverride?: number,
  topicIds: string[] = []
): Promise<BuildResult> {
  const preset = presetFor(boardCode);
  if (!preset || preset.status !== "live") return { ok: false, error: "unknown or unavailable board", status: 400 };
  if (mode === "simulation" && !preset.sim) {
    return { ok: false, error: "simulation not available for this board yet", status: 400 };
  }

  const chosen: string[] = [];
  let perSubject: number;
  let durationSec: number;
  // subject topicId → its focus (weak) sub-topics, when a drill is requested
  let focusBySubject: Map<string, string[]> | undefined;

  if (mode === "simulation" && preset.sim) {
    perSubject = preset.sim.questionsPerSubject;
    durationSec = preset.sim.durationMinutes * 60;
    const all = await boardSubjects(preset.code);
    if (preset.lockedFirstSubject) {
      const english =
        all.find((s) => s.topicId.endsWith(`-${preset.lockedFirstSubject!.slug}`)) ??
        all.find((s) => /english/i.test(s.topicId));
      if (english) chosen.push(english.topicId);
    }
    // The candidate's clicks ARE the paper. The setup page sends the exact
    // combination they picked, so it is served as-is — the board's own ordering
    // is never silently substituted (it used to be: every simulation came back
    // with whichever subjects happened to have the biggest bank). Slots are
    // topped up from the board's list ONLY when nothing was requested at all,
    // so a bare API call still gets a full board-true sitting.
    const requested = subjects
      .filter((s) => all.some((x) => x.topicId === s))
      .slice(0, preset.maxSubjectSlots);
    for (const id of requested) if (!chosen.includes(id)) chosen.push(id);
    if (requested.length === 0) {
      for (const s of all) {
        if (chosen.length >= preset.maxSubjectSlots) break;
        if (!chosen.includes(s.topicId)) chosen.push(s.topicId);
      }
    }
    if (chosen.length < 2) return { ok: false, error: "not enough subjects with content for a simulation", status: 409 };
  } else {
    const requested = subjects.filter((s) => /^[a-z0-9-]+$/.test(s)).slice(0, preset.maxSubjectSlots);
    if (!requested.length) return { ok: false, error: "subjects required for practice", status: 400 };
    // Weak-topic drill: when focus topics are supplied, keep only the chosen
    // subjects that actually own at least one of them, and sample strictly
    // within those topics — a drill must never silently widen back to the
    // whole subject.
    const focus = topicIds.filter((t) => /^[a-z0-9-]+$/.test(t));
    if (focus.length) {
      const rows = await prisma.topic.findMany({ where: { id: { in: focus } }, select: { id: true, parentId: true } });
      const grouped = new Map<string, string[]>();
      for (const r of rows) {
        if (!r.parentId) continue;
        const list = grouped.get(r.parentId) ?? [];
        list.push(r.id);
        grouped.set(r.parentId, list);
      }
      focusBySubject = grouped;
      const kept = requested.filter((s) => grouped.has(s));
      if (!kept.length) return { ok: false, error: "none of the focus topics belong to the selected subjects", status: 409 };
      chosen.push(...kept);
    } else {
      chosen.push(...requested);
    }
    perSubject = preset.practice.countOptions.includes(Number(count)) ? Number(count) : preset.practice.countOptions[0];
    durationSec = (minutesOverride && minutesOverride > 0 ? minutesOverride : perSubject * 75) * chosen.length;
  }

  // Board-true counts: in a SIMULATION the locked first subject carries its
  // own question count (JAMB: Use of English is 60), every other subject the
  // per-subject count (40) — so the sitting is 180 questions, not 4 x 40.
  // Practice is uniform: every chosen subject gets the same count, otherwise
  // the first subject the candidate happened to click got a 60-question paper
  // and the rest 10.
  const firstCount = mode === "simulation" ? (preset.sim?.firstSubjectQuestions ?? perSubject) : perSubject;

  const built: CbtSessionPaper["subjects"] = [];
  for (let index = 0; index < chosen.length; index += 1) {
    const topicId = chosen[index];
    const count = index === 0 ? firstCount : perSubject;
    const paper = await sampleSubjectQuestions(preset.code, topicId, count, focusBySubject?.get(topicId));
    if (paper) built.push(paper);
  }
  if (!built.length) return { ok: false, error: "no questions available for the selected subjects", status: 409 };

  return {
    ok: true,
    paper: {
      boardCode: preset.code,
      boardName: preset.name,
      mode,
      durationSec,
      subjects: built,
    },
  };
}
