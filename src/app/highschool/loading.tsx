import SectionLoading from "@/components/ui/SectionLoading";

/**
 * High School segment loading — cards grid. Delegates to the shared
 * SectionLoading shell (one implementation for every segment). Server
 * component, no fetching.
 */
export default function HighSchoolLoading() {
  return <SectionLoading segment="High School" variant="cards" />;
}
