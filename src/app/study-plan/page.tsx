import { redirect } from "next/navigation";

// The manual study-plan builder folded into the canonical Study plan surface
// (/battle-plan) in the IA rework — one plan page, not two. This route stays
// alive so old links and bookmarks land on the right place.
export default function StudyPlanRedirect() {
  redirect("/battle-plan");
}