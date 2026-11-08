import type { Metadata } from "next";
import { TeamView } from "@/components/team/team-view";

// Rendered client-side behind the session gate in AppShell, so there is no static shell to validate.
export const instant = false;

export const metadata: Metadata = { title: "Team" };

export default function Page() {
  return <TeamView />;
}
