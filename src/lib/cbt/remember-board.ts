// Remember the board a learner actually sat.
//
// The board is not a preference the app guesses: it is the board the learner
// chose when a paper was served. It is written when the paper is built (the
// /cbt/session page is where that happens) so the weak-topic drill, the
// first-run checklist and the plan all read the same board the learner sat.
//
// Never fatal: if the profile write fails, the paper still goes out.

import prisma from "@/lib/db";

export async function rememberBoard(userId: string, boardCode: string): Promise<void> {
  const code = boardCode.trim().toLowerCase();
  if (!userId || !code) return;
  await prisma.profile.upsert({
    where: { userId },
    create: { userId, preferredExam: code },
    update: { preferredExam: code },
  }).catch(() => null);
}
