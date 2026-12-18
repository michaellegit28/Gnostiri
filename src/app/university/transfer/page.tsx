import Link from "next/link";
import { redirect } from "next/navigation";
import prisma from "@/lib/db";
import { requireUniversityReader } from "@/lib/university-access";
import { resolveActiveCourseEnrollment } from "@/lib/university-course-access";
import TransferRequestForm from "./TransferRequestForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Request a course transfer — Gnostiri University",
  description: "Request an administrator-reviewed change to your active university course.",
};

/**
 * Controlled transfer request door.
 *
 * The learner never switches course here. This page shows the current active
 * course and the other published university courses, and hands the choice to
 * POST /api/university/transfer. Only an administrator can approve the move.
 */
export default async function UniversityTransferPage() {
  const user = await requireUniversityReader("/university/transfer");
  const enrollment = await resolveActiveCourseEnrollment(user.id);
  if (!enrollment?.course) redirect("/university/choose");
  const activeCourse = enrollment.course;

  let pending: {
    id: string;
    reason: string | null;
    requestedAt: Date;
    toCourse: { title: string; slug: string; code: string | null };
  } | null = null;
  let transfersUnavailable = false;

  try {
    pending = await prisma.courseTransfer.findFirst({
      where: { userId: user.id, status: "requested" },
      orderBy: { requestedAt: "desc" },
      select: {
        id: true,
        reason: true,
        requestedAt: true,
        toCourse: { select: { title: true, slug: true, code: true } },
      },
    });
  } catch {
    transfersUnavailable = true;
  }

  const courses = await prisma.course.findMany({
    where: {
      domain: "university",
      isPublished: true,
      id: { not: activeCourse.id },
    },
    select: {
      slug: true,
      title: true,
      code: true,
      level: true,
      department: true,
    },
    orderBy: [{ level: "asc" }, { code: "asc" }, { title: "asc" }],
  });

  return (
    <main className="min-h-screen bg-transparent text-slate-100">
      <div className="mx-auto max-w-4xl space-y-8 px-6 py-12 md:py-16">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-slate-400">
          <Link
            href={`/university/${activeCourse.slug}`}
            className="inline-flex min-h-[44px] items-center rounded transition-colors hover:text-electric-text focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {activeCourse.title}
          </Link>
          <span className="text-slate-600" aria-hidden>/</span>
          <span className="truncate text-slate-300">Request transfer</span>
        </nav>

        <header className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold-text">
            Gnostiri University
          </p>
          <h1 className="font-serif text-3xl font-bold tracking-tight md:text-4xl">
            Request a course transfer
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
            Your active course is <span className="font-semibold text-slate-200">{activeCourse.title}</span>.
            Choose another published course below and tell us why. An administrator reviews every
            transfer before your active enrollment changes; nothing moves automatically.
          </p>
        </header>

        {transfersUnavailable ? (
          <section
            role="alert"
            className="rounded-2xl border border-warning/40 bg-warning/10 p-5 text-sm text-warning-text"
          >
            Course transfers are not provisioned on this deployment yet. Your active course has not
            changed.
          </section>
        ) : pending ? (
          <section className="space-y-2 rounded-2xl border border-violet-400/30 bg-violet-500/10 p-5">
            <h2 className="font-serif text-xl font-bold">Transfer request awaiting review</h2>
            <p className="text-sm text-slate-300">
              {activeCourse.title} → {pending.toCourse.title}
              {pending.toCourse.code ? ` (${pending.toCourse.code})` : ""}
            </p>
            <p className="text-xs text-slate-400">
              Requested {pending.requestedAt.toISOString().slice(0, 10)}
              {pending.reason ? ` · ${pending.reason}` : ""}
            </p>
            <p className="text-xs text-slate-400">
              You will be notified when an administrator approves or rejects it. Only one request
              can be pending at a time.
            </p>
          </section>
        ) : courses.length === 0 ? (
          <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
            <p className="text-sm text-slate-400">
              There are no other published university courses to request right now.
            </p>
          </section>
        ) : (
          <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
            <TransferRequestForm
              courses={courses.map((course) => ({
                slug: course.slug,
                title: course.title,
                code: course.code,
                level: course.level,
              }))}
            />
          </section>
        )}
      </div>
    </main>
  );
}
