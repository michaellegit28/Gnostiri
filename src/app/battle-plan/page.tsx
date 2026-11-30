import { permanentRedirect } from "next/navigation";

/**
 * Battle Plan was renamed to "Study plan" in the IA rework — one door per
 * destination. The plan page lives at /study-plan; this route is a permanent
 * redirect so every old link, bookmark and nav entry lands on the real page.
 */
export default function BattlePlanRedirect() {
  permanentRedirect("/study-plan");
}