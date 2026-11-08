import type { Metadata } from "next";
import { SitesView } from "@/components/sites/sites-view";

// Rendered client-side behind the session gate in AppShell, so there is no static shell to validate.
export const instant = false;

export const metadata: Metadata = { title: "Sites" };

export default function SitesPage() {
  return <SitesView />;
}
