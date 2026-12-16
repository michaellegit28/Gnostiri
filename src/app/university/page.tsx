import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server-auth";
import { resolveActiveCourseEnrollment } from "@/lib/university-course-access";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Gnostiri University — courses, degrees and mastery",
  description:
    "Courses, degrees and mastery across programmes — one concept and lesson at a time, in teaching order.",
};

/**
 * The university index is a DOOR, not a catalogue.
 *
 * A learner with an active course goes straight to it. A learner without one
 * goes to the enrollment-choice door. The course catalogue deliberately does
 * not render here once a course is active: "other courses are invisible" only
 * becomes true if the index stops listing them.
 */
export default async function UniversityIndexPage() {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/university`);

  const enrollment = await resolveActiveCourseEnrollment(user.id);
  if (!enrollment?.course) redirect("/university/choose");

  redirect(`/university/${enrollment.course.slug}`);
}