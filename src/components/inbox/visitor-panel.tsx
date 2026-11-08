import { Clock, Globe, Monitor, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { describeUserAgent, formatRelative } from "@/lib/client/format";
import type { ConversationSummary } from "@/lib/client/types";

export function VisitorPanel({ conversation: c }: { conversation: ConversationSummary }) {
  return (
    <aside aria-label="Visitor details" className="hidden w-[280px] shrink-0 overflow-y-auto border-l border-line bg-surface p-5 xl:block">
      <div className="flex flex-col items-center border-b border-line pb-5 text-center">
        <Avatar name={c.visitor.name} size="lg" />
        <p className="mt-3 text-[15px] font-semibold">{c.visitor.name}</p>
        <p className="text-[12.5px] text-muted">Anonymous visitor</p>
        <div className="mt-3">
          <Badge tone={c.status === "open" ? "brand" : "neutral"}>{c.status === "open" ? "Open" : "Closed"}</Badge>
        </div>
      </div>
      <dl className="grid gap-4 pt-5 text-[13px]">
        <Detail icon={<Globe className="size-4" />} label="Current page">
          {c.visitor.lastPageUrl ? (
            <a href={c.visitor.lastPageUrl} target="_blank" rel="noreferrer" className="break-all text-brand hover:underline">
              {c.visitor.lastPageUrl.replace(/^https?:\/\//, "")}
            </a>
          ) : (
            "—"
          )}
        </Detail>
        <Detail icon={<Monitor className="size-4" />} label="Browser">
          {describeUserAgent(c.visitor.userAgent)}
        </Detail>
        <Detail icon={<Clock className="size-4" />} label="Last seen">
          {lastSeen(c.visitor.lastSeenAt)}
        </Detail>
        <Detail icon={<UserRound className="size-4" />} label="Assignee">
          {c.assignee?.name ?? "Unassigned"}
        </Detail>
      </dl>
    </aside>
  );
}

function lastSeen(iso: string) {
  const relative = formatRelative(iso);
  if (relative === "now") return "Just now";
  return /^\d/.test(relative) ? `${relative} ago` : relative;
}

function Detail({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 text-muted" aria-hidden="true">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-[11.5px] font-semibold tracking-wide text-muted uppercase">{label}</dt>
        <dd className="mt-0.5 text-ink-soft">{children}</dd>
      </div>
    </div>
  );
}
