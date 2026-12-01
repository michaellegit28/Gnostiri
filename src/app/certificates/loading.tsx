import SectionLoading from "@/components/ui/SectionLoading";

/**
 * Certificates segment loading — stack order applies after 01 (Skeleton) via the
 * shared SectionLoading shell. Server component, no fetching.
 */
export default function CertificatesLoading() {
  return <SectionLoading segment="Certificates" variant="cards" />;
}
