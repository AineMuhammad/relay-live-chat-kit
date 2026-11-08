import type { ConversationSummary } from "./types";

export interface InboxFilters {
  status: "open" | "closed";
  assignee: "all" | "me" | "unassigned";
  siteId?: string;
  q?: string;
}

export function inboxKey(filters: InboxFilters): string {
  const params = new URLSearchParams({ status: filters.status, assignee: filters.assignee });
  if (filters.siteId) params.set("siteId", filters.siteId);
  if (filters.q) params.set("q", filters.q);
  return `/api/conversations?${params}`;
}

export function filtersFromKey(key: string): InboxFilters | null {
  if (!key.startsWith("/api/conversations?")) return null;
  const params = new URLSearchParams(key.slice(key.indexOf("?") + 1));
  return {
    status: params.get("status") === "closed" ? "closed" : "open",
    assignee: (params.get("assignee") as InboxFilters["assignee"]) ?? "all",
    siteId: params.get("siteId") ?? undefined,
    q: params.get("q") ?? undefined,
  };
}

function matchesFilters(conversation: ConversationSummary, filters: InboxFilters, meId: string): boolean {
  if (conversation.status !== filters.status) return false;
  if (filters.assignee === "me" && conversation.assignee?.id !== meId) return false;
  if (filters.assignee === "unassigned" && conversation.assignee) return false;
  if (filters.siteId && conversation.site.id !== filters.siteId) return false;
  return true;
}

/** Applies a realtime conversation update to one cached inbox list, keeping newest-first order. */
export function upsertConversation(
  list: ConversationSummary[],
  conversation: ConversationSummary,
  filters: InboxFilters,
  meId: string,
): ConversationSummary[] {
  const rest = list.filter((c) => c.id !== conversation.id);
  if (!matchesFilters(conversation, filters, meId)) return rest;
  return [...rest, conversation].sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
}
