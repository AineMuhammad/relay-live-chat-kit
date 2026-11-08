import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteEditor } from "@/components/sites/site-editor";
import { LoadingState } from "@/components/ui/state-panel";

// Rendered client-side behind the session gate in AppShell, so there is no static shell to validate.
export const instant = false;

export const metadata: Metadata = { title: "Site settings" };

export default function SitePage() {
  return (
    <Suspense fallback={<LoadingState label="Loading site…" className="h-dvh" />}>
      <SiteEditor />
    </Suspense>
  );
}
