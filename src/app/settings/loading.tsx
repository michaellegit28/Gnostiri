import SectionLoading from "@/components/ui/SectionLoading";

/**
 * Settings segment loading — stack order applies after 01 (Skeleton) via the
 * shared SectionLoading shell. Server component, no fetching.
 */
export default function SettingsLoading() {
  return <SectionLoading segment="Settings" variant="form" />;
}
