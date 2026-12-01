import SectionLoading from "@/components/ui/SectionLoading";

/**
 * University segment loading — cards grid. Delegates to the shared
 * SectionLoading shell (one implementation for every segment). Server
 * component, no fetching.
 */
export default function UniversityLoading() {
  return <SectionLoading segment="University" variant="cards" />;
}
