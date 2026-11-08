"use client";

import { Inbox, Search } from "lucide-react";
import { useEffect, useState } from "react";
import useSWR from "swr";
import { Avatar } from "@/components/ui/avatar";
import { Select } from "@/components/ui/field";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/state-panel";
import { useRealtime } from "@/components/shell/realtime-provider";
import { formatRelative } from "@/lib/client/format";
import { inboxKey, type InboxFilters } from "@/lib/client/inbox-cache";
import type { ConversationSummary, SiteDto } from "@/lib/client/types";
import { cn } from "@/lib/cn";

interface Props {
  filters: InboxFilters;
  selectedId: string | null;
  onFiltersChange: (filters: InboxFilters) => void;
  onSelect: (id: string) => void;
}

const ASSIGNEE_TABS: { value: InboxFilters["assignee"]; label: string }[] = [
  { value: "all", label: "All" },
  { value: "me", label: "Mine" },
  { value: "unassigned", label: "Unassigned" },
];

export function ConversationList({ filters, selectedId, onFiltersChange, onSelect }: Props) {
  const { data, error, isLoading, mutate } = useSWR<{ conversations: ConversationSummary[] }>(inboxKey(filters));
  const { data: sitesData } = useSWR<{ sites: SiteDto[] }>("/api/sites");
  const { typing } = useRealtime();
  const [search, setSearch] = useState(filters.q ?? "");

  useEffect(() => {
    const timer = setTimeout(() => {
      if ((filters.q ?? "") !== search.trim()) onFiltersChange({ ...filters, q: search.trim() || undefined });
    }, 300);
    return () => clearTimeout(timer);
  }, [search, filters, onFiltersChange]);

  const conversations = data?.conversations ?? [];

  return (
    <>
      <div className="border-b border-line px-4 pt-5 pb-3">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h1 className="text-[20px] font-bold tracking-tight">Inbox</h1>
          <div role="tablist" aria-label="Status" className="flex rounded-[10px] bg-subtle p-0.5">
            {(["open", "closed"] as const).map((status) => (
              <button
                key={status}
                role="tab"
                aria-selected={filters.status === status}
                onClick={() => onFiltersChange({ ...filters, status })}
                className={cn(
                  "h-7 rounded-lg px-3 text-[12.5px] font-semibold capitalize transition",
                  filters.status === status ? "bg-surface text-ink shadow-card" : "text-muted hover:text-ink",
                )}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <label className="relative mb-3 block">
          <span className="sr-only">Search conversations</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search visitors or messages"
            className="h-9 w-full rounded-[10px] border border-line bg-canvas pr-3 pl-9 text-[13px] placeholder:text-muted/80 focus:border-brand focus:bg-surface focus:ring-4 focus:ring-[var(--ring)] focus:outline-none"
          />
        </label>

        <div className="flex items-center gap-2">
          <div role="tablist" aria-label="Assignee" className="flex flex-1 gap-1">
            {ASSIGNEE_TABS.map((tab) => (
              <button
                key={tab.value}
                role="tab"
                aria-selected={filters.assignee === tab.value}
                onClick={() => onFiltersChange({ ...filters, assignee: tab.value })}
                className={cn(
                  "h-7 rounded-full px-2.5 text-[12.5px] font-semibold transition",
                  filters.assignee === tab.value ? "bg-brand text-on-brand" : "text-muted hover:bg-subtle hover:text-ink",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <Select
            aria-label="Filter by site"
            value={filters.siteId ?? ""}
            onChange={(e) => onFiltersChange({ ...filters, siteId: e.target.value || undefined })}
            className="h-7 w-[118px] rounded-full px-2.5 pr-7 text-[12px] font-semibold shadow-none"
          >
            <option value="">All sites</option>
            {sitesData?.sites.map((site) => (
              <option key={site.id} value={site.id}>
                {site.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoading && !data ? (
          <ListSkeleton />
        ) : error ? (
          <ErrorState title="Couldn't load conversations" onRetry={() => mutate()} />
        ) : conversations.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={filters.q ? "No matches" : filters.status === "open" ? "Inbox zero" : "Nothing closed yet"}
            description={
              filters.q
                ? "Try a different search or clear the filters."
                : filters.status === "open"
                  ? "New visitor messages land here the moment they're sent."
                  : "Conversations you close will be archived here."
            }
          />
        ) : (
          <ul data-testid="conversation-list">
            {conversations.map((c) => (
              <li key={c.id}>
                <ConversationRow
                  conversation={c}
                  selected={c.id === selectedId}
                  typing={typing[c.id]?.who === "visitor"}
                  onSelect={() => onSelect(c.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function ConversationRow({ conversation: c, selected, typing, onSelect }: { conversation: ConversationSummary; selected: boolean; typing: boolean; onSelect: () => void }) {
  const unread = c.unreadCount > 0;
  return (
    <button
      onClick={onSelect}
      aria-current={selected ? "true" : undefined}
      data-testid="conversation-row"
      className={cn(
        "relative flex w-full gap-3 border-b border-line/70 px-4 py-3.5 text-left transition-colors",
        selected ? "bg-brand-soft/70" : "hover:bg-canvas",
      )}
    >
      {selected && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r bg-brand" aria-hidden="true" />}
      <Avatar name={c.visitor.name} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className={cn("truncate text-[13.5px]", unread ? "font-bold text-ink" : "font-semibold text-ink-soft")}>{c.visitor.name}</span>
          <time dateTime={c.lastMessageAt} className={cn("shrink-0 text-[11.5px]", unread ? "font-semibold text-brand" : "text-muted")}>
            {formatRelative(c.lastMessageAt)}
          </time>
        </span>
        <span className="mt-0.5 flex items-center gap-2">
          <span className={cn("line-clamp-1 flex-1 text-[13px]", unread ? "text-ink" : "text-muted")}>
            {typing ? <em className="font-medium text-brand not-italic">typing…</em> : c.lastMessagePreview}
          </span>
          {unread && (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-on-accent" aria-label={`${c.unreadCount} unread`}>
              {c.unreadCount}
            </span>
          )}
        </span>
        <span className="mt-1.5 flex items-center gap-2 text-[11.5px] text-muted">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <span className="size-2 shrink-0 rounded-full" style={{ background: c.site.color }} aria-hidden="true" />
            <span className="truncate">{c.site.name}</span>
          </span>
          {c.assignee ? (
            <span className="ml-auto inline-flex items-center gap-1">
              <Avatar name={c.assignee.name} size="xs" />
              <span className="truncate">{c.assignee.name.split(" ")[0]}</span>
            </span>
          ) : (
            <span className="ml-auto font-medium text-on-accent/80">Unassigned</span>
          )}
        </span>
      </span>
    </button>
  );
}

function ListSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading conversations">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex gap-3 border-b border-line/70 px-4 py-4">
          <Skeleton className="size-9 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-4/5" />
            <Skeleton className="h-2.5 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
