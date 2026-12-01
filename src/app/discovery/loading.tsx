import SectionLoading from "@/components/ui/SectionLoading";

/**
 * Discovery segment loading — cards grid. Delegates to the shared
 * SectionLoading shell (one implementation for every segment). Server
 * component, no fetching.
 */
export default function DiscoveryLoading() {
  return <SectionLoading segment="Discovery" variant="cards" />;
}
