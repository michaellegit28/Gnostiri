import SectionLoading from "@/components/ui/SectionLoading";

/**
 * Study plan segment loading — stack order applies after 01 (Skeleton) via the
 * shared SectionLoading shell. Server component, no fetching.
 */
export default function StudyPlanLoading() {
  return <SectionLoading segment="Study plan" variant="dashboard" />;
}
