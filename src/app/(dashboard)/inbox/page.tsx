import type { Metadata } from "next";
import { Suspense } from "react";
import { InboxView } from "@/components/inbox/inbox-view";
import { LoadingState } from "@/components/ui/state-panel";

// Rendered client-side behind the session gate in AppShell, so there is no static shell to validate.
export const instant = false;

export const metadata: Metadata = { title: "Inbox" };

export default function InboxPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading inbox…" className="h-dvh" />}>
      <InboxView />
    </Suspense>
  );
}
