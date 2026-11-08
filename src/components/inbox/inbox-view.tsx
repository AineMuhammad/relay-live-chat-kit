"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import type { InboxFilters } from "@/lib/client/inbox-cache";
import { cn } from "@/lib/cn";
import { ConversationList } from "./conversation-list";
import { ConversationPane } from "./conversation-pane";
import { MessageSquareDashed } from "lucide-react";
import { EmptyState } from "@/components/ui/state-panel";

/** All inbox state lives in the URL so views are linkable (email notifications deep-link to ?c=). */
export function InboxView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters: InboxFilters = {
    status: params.get("status") === "closed" ? "closed" : "open",
    assignee: (["me", "unassigned"].includes(params.get("assignee") ?? "") ? params.get("assignee") : "all") as InboxFilters["assignee"],
    siteId: params.get("site") ?? undefined,
    q: params.get("q") ?? undefined,
  };
  const selectedId = params.get("c");

  const update = useCallback(
    (changes: Record<string, string | undefined>) => {
      const next = new URLSearchParams(params);
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      router.replace(`${pathname}?${next}`, { scroll: false });
    },
    [params, pathname, router],
  );

  return (
    <div className="flex h-[calc(100dvh-68px)] md:h-dvh">
      <section
        aria-label="Conversations"
        className={cn("w-full shrink-0 flex-col border-r border-line bg-surface md:flex md:w-[340px] lg:w-[360px]", selectedId ? "hidden" : "flex")}
      >
        <ConversationList
          filters={filters}
          selectedId={selectedId}
          onFiltersChange={(f) =>
            update({
              status: f.status === "open" ? undefined : f.status,
              assignee: f.assignee === "all" ? undefined : f.assignee,
              site: f.siteId,
              q: f.q,
            })
          }
          onSelect={(id) => update({ c: id })}
        />
      </section>
      <section aria-label="Conversation" className={cn("min-w-0 flex-1 flex-col bg-canvas md:flex", selectedId ? "flex" : "hidden")}>
        {selectedId ? (
          <ConversationPane key={selectedId} id={selectedId} onBack={() => update({ c: undefined })} />
        ) : (
          <EmptyState
            className="m-auto"
            icon={MessageSquareDashed}
            title="Pick a conversation"
            description="Choose a conversation from the list to read the thread and reply in real time."
          />
        )}
      </section>
    </div>
  );
}
