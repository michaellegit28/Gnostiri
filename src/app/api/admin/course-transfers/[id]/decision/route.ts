import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { canDecideTransfer, ENDED_ENROLLMENT_STATUS } from "@/lib/course-transfer";

export const dynamic = "force-dynamic";

// POST /api/admin/course-transfers/{id}/decision { decision: "approve" | "reject", decisionNote? }
//
// The ONLY place a controlled course transfer becomes real. Students request;
// an authenticated ADMIN_EMAILS administrator decides here. Approval ends the
// student's active enrollment as history and activates the target course;
// rejection leaves the enrollment exactly as it is.

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, authorized } = await requireAdmin();
  if (!authorized || !user) {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as {
    decision?: unknown;
    decisionNote?: unknown;
  } | null;
  const decision = body?.decision === "approve" || body?.decision === "reject" ? body.decision : null;
  const decisionNote = typeof body?.decisionNote === "string" ? body.decisionNote.slice(0, 500) : null;
  if (!decision) return NextResponse.json({ error: "decision must be approve or reject" }, { status: 400 });

  const transfer = await prisma.courseTransfer.findUnique({ where: { id: params.id } });
  if (!transfer) return NextResponse.json({ error: "Transfer not found" }, { status: 404 });
  if (!canDecideTransfer(transfer.status)) {
    return NextResponse.json({ error: "This transfer has already been decided" }, { status: 409 });
  }

  const decidedAt = new Date();

  if (decision === "reject") {
    await prisma.courseTransfer.update({
      where: { id: transfer.id },
      data: {
        status: "rejected",
        decidedAt,
        approvedById: user.id,
        decisionNote,
      },
    });
    return NextResponse.json({ transferId: transfer.id, status: "rejected" });
  }

  try {
    await prisma.$transaction(async (tx) => {
      // The active enrollment must still be the one the request was made from:
      // a request cannot silently move a student from a newer course.
      const active = await tx.courseEnrollment.findFirst({
        where: { userId: transfer.userId, status: "active" },
        select: { id: true, courseId: true },
      });
      if (!active || active.courseId !== transfer.fromCourseId) {
        throw new Error("ACTIVE_COURSE_CHANGED");
      }

      const target = await tx.course.findFirst({
        where: { id: transfer.toCourseId, domain: "university", isPublished: true },
        select: { id: true },
      });
      if (!target) throw new Error("TARGET_COURSE_UNAVAILABLE");

      await tx.courseEnrollment.update({
        where: { id: active.id },
        data: { status: ENDED_ENROLLMENT_STATUS, endedAt: decidedAt },
      });

      const existingTarget = await tx.courseEnrollment.findUnique({
        where: { userId_courseId: { userId: transfer.userId, courseId: target.id } },
        select: { id: true },
      });
      if (existingTarget) {
        await tx.courseEnrollment.update({
          where: { id: existingTarget.id },
          data: { status: "active", startedAt: decidedAt, endedAt: null },
        });
      } else {
        await tx.courseEnrollment.create({
          data: { userId: transfer.userId, courseId: target.id, status: "active", startedAt: decidedAt },
        });
      }

      await tx.courseTransfer.update({
        where: { id: transfer.id },
        data: {
          status: "approved",
          decidedAt,
          approvedById: user.id,
          decisionNote,
        },
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message === "ACTIVE_COURSE_CHANGED") {
      return NextResponse.json(
        { error: "The learner's active course changed after this request; cancel and re-request" },
        { status: 409 },
      );
    }
    if (error instanceof Error && error.message === "TARGET_COURSE_UNAVAILABLE") {
      return NextResponse.json({ error: "The target course is no longer available" }, { status: 409 });
    }
    throw error;
  }

  return NextResponse.json({ transferId: transfer.id, status: "approved" });
}