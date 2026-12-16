import { useParams } from "../lib/router";
import { LibraryReader } from "../components/LibraryReader";
import { LibraryView } from "../components/LibraryView";

/* ── Library screens ───────────────────────────────────────────────────────
   Three collections, one component each for the shelf and one for the reader.
   The copy is what differs.                                                 */

export function UniversityLibrary() {
  return (
    <LibraryView
      collection="university"
      title="Course library"
      description="The texts, notes, past questions and problem sets for your courses. Open items read in full here; licensed textbooks can be requested from the department."
    />
  );
}

export function UniversityLibraryItem() {
  const { id = "" } = useParams<{ id: string }>();
  return <LibraryReader id={id} backTo="/university/library" backLabel="Back to the course library" />;
}

export function HSLibrary() {
  return (
    <LibraryView
      collection="highschool"
      title="Past questions"
      description="Past papers and revision notes by subject, free to read. Every question in practice and mocks is drawn from this shelf."
    />
  );
}

export function HSLibraryItem() {
  const { id = "" } = useParams<{ id: string }>();
  return <LibraryReader id={id} backTo="/highschool/library" backLabel="Back to past questions" />;
}

export function DiscoveryLibrary() {
  return (
    <LibraryView
      collection="discovery"
      title="Open library"
      description="Open textbooks, public-domain classics and works their authors have given away. Everything on this shelf is free to read."
    />
  );
}

export function DiscoveryLibraryItem() {
  const { id = "" } = useParams<{ id: string }>();
  return <LibraryReader id={id} backTo="/discovery/library" backLabel="Back to the open library" />;
}
