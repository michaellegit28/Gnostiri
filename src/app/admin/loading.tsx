import SectionLoading from "@/components/ui/SectionLoading";

/**
 * Admin segment loading — list of records. Delegates to the shared
 * SectionLoading shell. Server component, no fetching.
 */
export default function AdminLoading() {
  return <SectionLoading segment="Admin" variant="list" />;
}
