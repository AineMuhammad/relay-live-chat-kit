import { Globe, MessagesSquare, UserRound, Users, Zap, type LucideIcon } from "lucide-react";

export const NAV_ITEMS: { href: string; label: string; short: string; icon: LucideIcon }[] = [
  { href: "/inbox", label: "Inbox", short: "Inbox", icon: MessagesSquare },
  { href: "/sites", label: "Sites", short: "Sites", icon: Globe },
  { href: "/canned", label: "Canned replies", short: "Replies", icon: Zap },
  { href: "/team", label: "Team", short: "Team", icon: Users },
  { href: "/account", label: "Account", short: "Account", icon: UserRound },
];
