import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server-auth";

/**
 * University read access — Phase 0.
 *
 * This is deliberately NOT the final course-subscription gate. It closes the
 * anonymous hole first: no university course, lesson body, concept spine or
 * exam shell may be read before the caller is known. Per-course
 * authorization arrives with `CourseEnrollment` and a server-side
 * `resolveActiveCourse()` in the subscription phase.
 *
 * A signed-in preview remains open for now, because payments are not wired
 * and a full premium wall would close the university lane entirely. Phase 1
 * replaces that preview with real course ownership.
 */
export async function requireUniversityReader(nextPath: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}