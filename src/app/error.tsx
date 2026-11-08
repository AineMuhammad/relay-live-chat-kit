"use client";

import { ErrorState } from "@/components/ui/state-panel";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <ErrorState className="min-h-dvh" title="Something went wrong" description="An unexpected error occurred. Try again." onRetry={reset} />;
}
