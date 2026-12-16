import { redirect } from "next/navigation";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import { resolveActiveCourseEnrollment } from "@/lib/university-course-access";
import { hasPremiumAccess } from "@/lib/entitlements";
import EnrollCourseButton from "./EnrollCourseButton";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Choose your university course — Gnostiri University",
  description: "Choose the one university course you want to study. You can switch later through a controlled transfer.",
};

/**
 * The enrollment-choice door.
 *
 * Deliberately NOT course-gated: it is the place a learner without an active
 * course goes. It never lists "other courses" as study content — each card is
 * an enrollment request. Once a course is active, this page redirects away.
 */
export default async function UniversityChoosePage() {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/university/choose`);

  const enrollment = await resolveActiveCourseEnrollment(user.id);
  if (enrollment?.course) redirect(`/university/${enrollment.course.slug}`);

  const hasAccess = await hasPremiumAccess({ id: user.id, email: user.email }, "university");

  const courses = await prisma.course.findMany({
    where: { domain: "university", isPublished: true },
    select: {
      id: true,
      slug: true,
      title: true,
      code: true,
      level: true,
      department: true,
      description: true,
    },
    orderBy: [{ level: "asc" }, { code: "asc" }, { title: "asc" }],
  });

  return (
    <main className="min-h-screen bg-transparent text-slate-100">
      <div className="mx-auto max-w-5xl px-6 py-12 md:py-16 space-y-10">
        <header className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-electric-text">
            Gnostiri University
          </p>
          <h1 className="font-serif text-4xl font-bold tracking-tight md:text-5xl">
            Choose your course
          </h1>
          <p className="max-w-2xl text-slate-400">
            University study is course-specific: choose the one course you want to work through now.
            Switching later is a controlled transfer, so no other course content is visible while you study.
          </p>
          {!hasAccess && (
            <p className="rounded-xl border border-gold/40 bg-gold/10 p-4 text-sm text-gold-text">
              Course access is required to enroll. The buttons below stay disabled until your course
              subscription is active.
            </p>
          )}
        </header>

        {courses.length === 0 ? (
          <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-8 text-center">
            <p className="text-slate-400">No university courses are open for enrollment yet.</p>
          </section>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {courses.map((course) => (
              <li
                key={course.id}
                className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.02] p-6"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                    {course.code && <span className="font-mono tracking-[0.18em]">{course.code}</span>}
                    {course.level != null && <span>· {course.level} level</span>}
                    {course.department && <span>· {course.department}</span>}
                  </div>
                  <h2 className="font-serif text-xl font-bold">{course.title}</h2>
                  {course.description && (
                    <p className="text-sm leading-relaxed text-slate-400">{course.description}</p>
                  )}
                </div>
                <EnrollCourseButton
                  courseSlug={course.slug}
                  courseTitle={course.title}
                  disabled={!hasAccess}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}