import { NextRequest, NextResponse } from "next/server";
import { buildCbtSession } from "@/lib/cbt/session";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";

/**
 * POST /api/cbt/session — build a question paper for a CBT sitting.
 * Body: { boardCode, mode, subjects?: string[], count?: number }
 * correctAnswer is NEVER included in the response.
 *
 * The board the learner sits is remembered on their profile: the weak-topic
 * drill, the first-run checklist and the plan all read it, so "JAMB" is a
 * choice the learner made rather than a hard-coded guess.
 */
export async function POST(req: NextRequest) {
  let body: { boardCode?: string; mode?: string; subjects?: string[]; count?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }
  const mode = body.mode === "practice" ? "practice" : "simulation";
  const result = await buildCbtSession(body.boardCode ?? "", mode, body.subjects ?? [], body.count);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });

  const boardCode = (body.boardCode ?? "").trim().toLowerCase();
  if (boardCode) {
    const user = await getCurrentUser();
    if (user) {
      // A remembered board is a convenience, never a blocker: if the profile
      // write fails, the paper still goes out.
      await prisma.profile.upsert({
        where: { userId: user.id },
        create: { userId: user.id, preferredExam: boardCode },
        update: { preferredExam: boardCode },
      }).catch(() => null);
    }
  }

  return NextResponse.json(result.paper);
}
