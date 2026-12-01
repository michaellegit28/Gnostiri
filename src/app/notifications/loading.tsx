import SectionLoading from "@/components/ui/SectionLoading";

/**
 * Notifications segment loading — stack order applies after 01 (Skeleton) via the
 * shared SectionLoading shell. Server component, no fetching.
 */
export default function NotificationsLoading() {
  return <SectionLoading segment="Notifications" variant="list" />;
}
