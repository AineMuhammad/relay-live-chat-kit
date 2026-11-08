import type { Metadata } from "next";
import { CannedView } from "@/components/canned/canned-view";

// Rendered client-side behind the session gate in AppShell, so there is no static shell to validate.
export const instant = false;

export const metadata: Metadata = { title: "Canned replies" };

export default function Page() {
  return <CannedView />;
}
