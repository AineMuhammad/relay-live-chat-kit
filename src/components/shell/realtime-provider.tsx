"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useSWRConfig } from "swr";
import { filtersFromKey, upsertConversation } from "@/lib/client/inbox-cache";
import type { ChatMessage, ConversationDetail, ConversationSummary } from "@/lib/client/types";
import { mergeMessages } from "@/shared/ordering";

export type StreamStatus = "connecting" | "live" | "offline";
type Typing = { who: "visitor" | "agent"; name: string | null };
type MessageListener = (conversation: ConversationSummary, message: ChatMessage) => void;

interface RealtimeValue {
  status: StreamStatus;
  typing: Record<string, Typing>;
  onMessage: (listener: MessageListener) => () => void;
}

const RealtimeContext = createContext<RealtimeValue>({ status: "connecting", typing: {}, onMessage: () => () => undefined });

const TYPING_TTL_MS = 4000;

/**
 * Owns the dashboard's single SSE connection and folds every event into the SWR cache,
 * so lists and open conversations update without refetching.
 */
export function RealtimeProvider({ meId, children }: { meId: string; children: ReactNode }) {
  const { cache, mutate } = useSWRConfig();
  const [status, setStatus] = useState<StreamStatus>("connecting");
  const [typing, setTyping] = useState<Record<string, Typing>>({});
  const listeners = useRef(new Set<MessageListener>());
  const typingTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const clearTyping = useCallback((conversationId: string) => {
    clearTimeout(typingTimers.current.get(conversationId));
    setTyping((prev) => {
      const next = { ...prev };
      delete next[conversationId];
      return next;
    });
  }, []);

  useEffect(() => {
    let source: EventSource;
    let retry: ReturnType<typeof setTimeout>;
    let hadConnection = false;

    const applyConversation = (conversation: ConversationSummary) => {
      for (const key of cache.keys()) {
        const filters = filtersFromKey(key);
        if (!filters) continue;
        if (filters.q) {
          void mutate(key);
          continue;
        }
        void mutate(
          key,
          (current?: { conversations: ConversationSummary[] }) =>
            current && { conversations: upsertConversation(current.conversations, conversation, filters, meId) },
          { revalidate: false },
        );
      }
      void mutate(
        `/api/conversations/${conversation.id}`,
        (current?: ConversationDetail) => current && { ...current, conversation },
        { revalidate: false },
      );
    };

    const connect = () => {
      source = new EventSource("/api/stream");
      source.addEventListener("ready", () => {
        setStatus("live");
        // After a drop we may have missed events: refetch whatever is on screen.
        if (hadConnection) void mutate((key) => typeof key === "string" && key.startsWith("/api/conversations"));
        hadConnection = true;
      });
      source.addEventListener("message", (e) => {
        const { conversation, message } = JSON.parse(e.data) as { conversation: ConversationSummary; message: ChatMessage };
        applyConversation(conversation);
        void mutate(
          `/api/conversations/${conversation.id}`,
          (current?: ConversationDetail) =>
            current && { conversation, messages: mergeMessages(current.messages, [message]) },
          { revalidate: false },
        );
        if (message.author === "visitor") clearTyping(conversation.id);
        listeners.current.forEach((listener) => listener(conversation, message));
      });
      source.addEventListener("conversation", (e) => {
        applyConversation((JSON.parse(e.data) as { conversation: ConversationSummary }).conversation);
      });
      source.addEventListener("typing", (e) => {
        const { conversationId, who, name } = JSON.parse(e.data) as Typing & { conversationId: string };
        setTyping((prev) => ({ ...prev, [conversationId]: { who, name } }));
        clearTimeout(typingTimers.current.get(conversationId));
        typingTimers.current.set(conversationId, setTimeout(() => clearTyping(conversationId), TYPING_TTL_MS));
      });
      source.onerror = () => {
        setStatus("offline");
        if (source.readyState === EventSource.CLOSED) retry = setTimeout(connect, 3000);
      };
    };

    connect();
    const timers = typingTimers.current;
    return () => {
      clearTimeout(retry);
      source.close();
      timers.forEach(clearTimeout);
    };
  }, [cache, mutate, meId, clearTyping]);

  const onMessage = useCallback((listener: MessageListener) => {
    listeners.current.add(listener);
    return () => void listeners.current.delete(listener);
  }, []);

  return <RealtimeContext value={{ status, typing, onMessage }}>{children}</RealtimeContext>;
}

export const useRealtime = () => useContext(RealtimeContext);
