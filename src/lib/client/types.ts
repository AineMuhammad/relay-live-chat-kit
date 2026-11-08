import type { CannedReply, Site } from "@/db/schema";
import type { PublicAgent } from "@/server/agents";
import type { ConversationSummary } from "@/server/conversations";
import type { ChatMessage } from "@/shared/types";

/** JSON-serialised shapes the dashboard receives from the API. */
type Serialized<T> = { [K in keyof T]: T[K] extends Date ? string : T[K] extends Date | null ? string | null : T[K] };

export type { ChatMessage, ConversationSummary, PublicAgent };
export type SiteDto = Serialized<Site>;
export type CannedReplyDto = Serialized<CannedReply>;
export type ConversationDetail = { conversation: ConversationSummary; messages: DisplayMessage[] };

/** A message as rendered: optimistic sends have no seq until the server acknowledges them. */
export type DisplayMessage = Omit<ChatMessage, "seq"> & { seq: number | null; status?: "sending" | "failed" };
