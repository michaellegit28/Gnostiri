import { Compass } from "lucide-react";
import { Button, EmptyState } from "../components/ui";
import { usePageTitle } from "../lib/router";
import { useStore } from "../lib/store";

export function NotFound() {
  usePageTitle("Page not found");
  const { state } = useStore();
  const home = state.lastDest ? `/${state.lastDest}` : "/";
  return (
    <div className="mx-auto max-w-xl py-10">
      <EmptyState
        icon={Compass}
        title="There is nothing at this address"
        description="The link may be from an earlier version of the prototype, or it may have a typo in it."
        action={<Button to={home}>Go to your division</Button>}
      />
    </div>
  );
}
