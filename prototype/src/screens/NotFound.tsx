import { Compass } from "lucide-react";
import { usePageTitle } from "../lib/router";
import { Button, EmptyState } from "../components/ui";

export function NotFound() {
  usePageTitle("Not found");
  return (
    <div className="mx-auto max-w-measure">
      <header className="mb-6">
        <p className="eyebrow mb-2">Gnostiri</p>
        <h1 className="text-display-lg text-ink">Page not found</h1>
      </header>
      <EmptyState
      icon={Compass}
      title="That page does not exist"
      description="The link may be old, or the page may have moved into one of the three destinations."
      action={
        <div className="flex flex-wrap justify-center gap-2">
          <Button to="/" variant="secondary">
            Go home
          </Button>
          <Button to="/university" variant="ghost">
            University
          </Button>
          <Button to="/highschool" variant="ghost">
            High School
          </Button>
          <Button to="/discovery" variant="ghost">
            Discovery
          </Button>
        </div>
      }
      />
    </div>
  );
}
