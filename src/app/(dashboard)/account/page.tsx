import type { Metadata } from "next";
import { AccountView } from "@/components/team/account-view";

// Rendered client-side behind the session gate in AppShell, so there is no static shell to validate.
export const instant = false;

export const metadata: Metadata = { title: "Account" };

export default function Page() {
  return <AccountView />;
}
