import { Component, type ReactNode } from "react";
import { Button, ErrorState } from "./ui";

/** A render error shows a designed message instead of a blank frame. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="grid h-full place-items-center p-6">
        <ErrorState
          title="Something went wrong"
          description={this.state.error.message || "The prototype hit an unexpected error."}
          action={
            <Button
              onClick={() => {
                this.setState({ error: null });
                window.location.hash = "/";
              }}
            >
              Go home
            </Button>
          }
        />
      </div>
    );
  }
}
