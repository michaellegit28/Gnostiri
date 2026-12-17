import prisma from "@/lib/db";

/**
 * Best-effort audit of a REFUSED admin attempt.
 *
 * This is deliberately separate from the access decision: catching and
 * logging the failure is the whole point. If the audit table is not provisioned
 * yet, the refusal still stands and the page/route keeps working; the failure is
 * observable instead of silent.
 */
export async function recordAdminDenial(input: {
  user: { id: string; email?: string | null } | null;
  reason: string;
  surface?: string | null;
}) {
  try {
    await prisma.adminAccessAudit.create({
      data: {
        actorUserId: input.user?.id ?? null,
        actorEmail: input.user?.email ?? null,
        authorized: false,
        reason: input.reason,
        surface: input.surface ?? null,
      },
    });
  } catch (error) {
    console.error("Failed to record an admin access denial", error);
  }
}