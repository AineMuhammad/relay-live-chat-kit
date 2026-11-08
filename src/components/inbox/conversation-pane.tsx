"use client";

import { ArrowLeft, CheckCircle2, ExternalLink, RotateCcw, UserPlus } from "lucide-react";
import { useEffect, useRef } from "react";
import useSWR from "swr";
import { useMe } from "@/components/shell/agent-context";
import { useRealtime } from "@/components/shell/realtime-provider";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { ErrorState, LoadingState } from "@/components/ui/state-panel";
import { useToast } from "@/components/ui/toast";
import { api, ApiError, newClientId } from "@/lib/client/api";
import type { ConversationDetail, ConversationSummary, DisplayMessage, PublicAgent } from "@/lib/client/types";
import { mergeMessages } from "@/shared/ordering";
import { Composer } from "./composer";
import { MessageList } from "./message-list";
import { TypingIndicator } from "./typing-indicator";
import { VisitorPanel } from "./visitor-panel";

export function ConversationPane({ id, onBack }: { id: string; onBack: () => void }) {
  const key = `/api/conversations/${id}`;
  const { data, error, isLoading, mutate } = useSWR<ConversationDetail>(key);
  const { data: team } = useSWR<{ agents: PublicAgent[] }>("/api/agents");
  const { typing } = useRealtime();
  const me = useMe();
  const toast = useToast();
  const conversation = data?.conversation;
  // Replies are posted one at a time so their server order matches the order they were typed.
  const outbox = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    if (conversation && conversation.unreadCount > 0 && document.visibilityState === "visible") {
      void api(`${key}/read`, { method: "POST" }).catch(() => undefined);
    }
  }, [key, conversation]);

  if (isLoading && !data) return <LoadingState label="Loading conversation…" className="flex-1" />;
  if (error || !data || !conversation) {
    const missing = error instanceof ApiError && error.status === 404;
    return (
      <ErrorState
        className="flex-1"
        title={missing ? "Conversation not found" : "Couldn't load this conversation"}
        description={missing ? "It may have been deleted along with its site." : undefined}
        onRetry={missing ? undefined : () => mutate()}
      />
    );
  }

  const patchMessages = (fn: (messages: DisplayMessage[]) => DisplayMessage[]) =>
    mutate((current) => current && { ...current, messages: fn(current.messages) }, { revalidate: false });

  function send(body: string, clientId = newClientId()) {
    const pending: DisplayMessage = {
      id: clientId,
      seq: null,
      clientId,
      author: "agent",
      authorName: me.name,
      body,
      createdAt: new Date().toISOString(),
      status: "sending",
    };
    void patchMessages((messages) => [...messages.filter((m) => m.clientId !== clientId || m.seq !== null), pending]);
    outbox.current = outbox.current.then(() => post(body, clientId));
  }

  async function post(body: string, clientId: string) {
    try {
      const { message } = await api<{ message: DisplayMessage }>(`${key}/messages`, { method: "POST", json: { body, clientId } });
      await patchMessages((messages) => mergeMessages(messages, [message]));
    } catch (e) {
      await patchMessages((messages) => messages.map((m) => (m.seq === null && m.clientId === clientId ? { ...m, status: "failed" } : m)));
      toast("error", e instanceof ApiError ? e.message : "Message not sent");
    }
  }

  async function update(changes: { status?: "open" | "closed"; assigneeId?: string | null }, success: string) {
    try {
      const res = await api<{ conversation: ConversationSummary }>(key, { method: "PATCH", json: changes });
      await mutate((current) => current && { ...current, conversation: res.conversation }, { revalidate: true });
      toast("success", success);
    } catch (e) {
      toast("error", e instanceof ApiError ? e.message : "Update failed");
    }
  }

  const closed = conversation.status === "closed";
  const visitorTyping = typing[id];

  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center gap-x-3 gap-y-2.5 border-b border-line bg-surface px-3 py-3 sm:px-5">
          <Button variant="ghost" size="icon" className="md:hidden" onClick={onBack} aria-label="Back to conversations">
            <ArrowLeft className="size-5" aria-hidden="true" />
          </Button>
          <Avatar name={conversation.visitor.name} />
          <div className="min-w-[120px] flex-1">
            <h2 className="truncate text-[15px] font-semibold" data-testid="conversation-title">
              {conversation.visitor.name}
            </h2>
            <p className="flex min-w-0 items-center gap-1.5 text-[12px] text-muted">
              <span className="size-2 shrink-0 rounded-full" style={{ background: conversation.site.color }} aria-hidden="true" />
              <span className="truncate">{conversation.site.name}</span>
              {conversation.visitor.lastPageUrl && (
                <a
                  href={conversation.visitor.lastPageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="hidden min-w-0 items-center gap-1 hover:text-brand lg:inline-flex xl:hidden"
                >
                  <span className="truncate">· {new URL(conversation.visitor.lastPageUrl).pathname}</span>
                  <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                </a>
              )}
            </p>
          </div>
          <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
            {!conversation.assignee && (
              <Button variant="secondary" size="sm" aria-label="Assign to me" onClick={() => update({ assigneeId: me.id }, "Assigned to you")}>
                <UserPlus className="size-4" aria-hidden="true" />
                <span className="sm:hidden 2xl:inline">Assign to me</span>
                <span className="hidden sm:inline 2xl:hidden">Me</span>
              </Button>
            )}
            <Select
              aria-label="Assignee"
              value={conversation.assignee?.id ?? ""}
              onChange={(e) => {
                const agent = team?.agents.find((a) => a.id === e.target.value);
                void update({ assigneeId: e.target.value || null }, agent ? `Assigned to ${agent.name}` : "Unassigned");
              }}
              className="h-8 min-w-0 flex-1 rounded-lg text-[13px] sm:w-40 sm:flex-none"
            >
              <option value="">Unassigned</option>
              {team?.agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.id === me.id ? `Me · ${agent.name.split(" ")[0]}` : agent.name}
                </option>
              ))}
            </Select>
            {closed ? (
              <Button variant="secondary" size="sm" onClick={() => update({ status: "open" }, "Conversation reopened")}>
                <RotateCcw className="size-4" aria-hidden="true" />
                Reopen
              </Button>
            ) : (
              <Button size="sm" onClick={() => update({ status: "closed" }, "Conversation closed")}>
                <CheckCircle2 className="size-4" aria-hidden="true" />
                Close
              </Button>
            )}
          </div>
        </header>

        <MessageList messages={data.messages} onRetry={(m) => send(m.body, m.clientId ?? undefined)} />
        <TypingIndicator typing={visitorTyping} />
        {closed && (
          <p className="border-t border-line bg-accent-soft px-5 py-2 text-[12.5px] text-on-accent">
            This conversation is closed. The visitor can reopen it by sending a new message.
          </p>
        )}
        <Composer conversation={conversation} onSend={send} />
      </div>
      <VisitorPanel conversation={conversation} />
    </div>
  );
}
