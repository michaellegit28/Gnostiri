import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import { resolveActiveCourseEnrollment } from "@/lib/university-course-access";
import { evaluateTransferRequest } from "@/lib/course-transfer";
import { notifyAdmins } from "@/lib/notify";

export const dynamic = "force-dynamic";

// POST /api/university/transfer — request a CONTROLLED course change.
//
// The student never moves themselves. This route only stores a request. The
// enrollment changes when an administrator approves it in the admin decision
// route, so a student cannot jump between courses by calling an API.
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { toCourseSlug?: unknown; reason?: unknown } | null;
  const toCourseSlug = typeof body?.toCourseSlug === "string" ? body.toCourseSlug.trim() : "";
  const reason = typeof body?.reason === "string" ? body.reason.slice(0, 500) : null;
  if (!toCourseSlug) return NextResponse.json({ error: "toCourseSlug is required" }, { status: 400 });

  const active = await resolveActiveCourseEnrollment(user.id);
  if (!active?.course) {
    return NextResponse.json({ error: "Choose a university course to enroll first." }, { status: 403 });
  }

  const target = await prisma.course.findFirst({
    where: { slug: toCourseSlug, domain: "university", isPublished: true },
    select: { id: true, slug: true, title: true },
  });
  if (!target) return NextResponse.json({ error: "Course not found" }, { status: 404 });

  const decision = evaluateTransferRequest(active.course.id, target.id);
  if (decision.status === "already-active") {
    return NextResponse.json({ error: decision.message }, { status: 409 });
  }
  if (!decision.allowed) {
    return NextResponse.json({ error: decision.message }, { status: 403 });
  }

  const pending = await prisma.courseTransfer.findFirst({
    where: { userId: user.id, status: "requested" },
    select: { id: true },
  });
  if (pending) {
    return NextResponse.json({ error: "You already have a transfer request awaiting review" }, { status: 409 });
  }

  const transfer = await prisma.courseTransfer.create({
    data: {
      userId: user.id,
      fromCourseId: active.course.id,
      toCourseId: target.id,
      status: "requested",
      reason,
    },
    select: { id: true, status: true, requestedAt: true, toCourseId: true },
  });

  // A queued transfer should not wait silently for someone to open a page.
  try {
    await notifyAdmins({
      title: "A course transfer needs review",
      body: `${active.course.title} → ${target.title}`,
      href: "/admin/review",
    });
  } catch {
    console.error("Failed to notify admins about a course transfer request");
  }

  return NextResponse.json({ requested: true, transfer }, { status: 201 });
}