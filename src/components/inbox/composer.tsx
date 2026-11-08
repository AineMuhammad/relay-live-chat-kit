"use client";

import { SendHorizontal, Zap } from "lucide-react";
import Link from "next/link";
import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import useSWR from "swr";
import { useMe } from "@/components/shell/agent-context";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client/api";
import type { CannedReplyDto, ConversationSummary } from "@/lib/client/types";
import { cn } from "@/lib/cn";
import { cannedQuery, expandCannedReply } from "@/shared/canned";

const TYPING_INTERVAL_MS = 2500;

export function Composer({ conversation, onSend }: { conversation: ConversationSummary; onSend: (body: string) => void }) {
  const me = useMe();
  const { data } = useSWR<{ replies: CannedReplyDto[] }>("/api/canned");
  const [value, setValue] = useState("");
  const [pickerForced, setPickerForced] = useState(false);
  const [active, setActive] = useState(0);
  const lastTyping = useRef(0);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const listId = useId();

  const query = pickerForced ? "" : cannedQuery(value);
  const open = query !== null;
  const matches = useMemo(() => {
    if (query === null) return [];
    return (data?.replies ?? []).filter((r) => r.shortcut.includes(query) || r.title.toLowerCase().includes(query));
  }, [data, query]);

  function choose(reply: CannedReplyDto) {
    setValue(
      expandCannedReply(reply.body, {
        visitorName: conversation.visitor.name.split(" ")[0],
        agentName: me.name.split(" ")[0],
        siteName: conversation.site.name,
      }),
    );
    setPickerForced(false);
    setActive(0);
    requestAnimationFrame(() => textarea.current?.focus());
  }

  function submit() {
    const body = value.trim();
    if (!body) return;
    onSend(body);
    setValue("");
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (open && matches.length > 0) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setActive((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length);
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        choose(matches[Math.min(active, matches.length - 1)]);
        return;
      }
    }
    if (open && e.key === "Escape") {
      e.preventDefault();
      setPickerForced(false);
      if (!pickerForced) setValue("");
      return;
    }
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  }

  function onChange(next: string) {
    setValue(next);
    setActive(0);
    setPickerForced(false);
    const now = Date.now();
    if (next && now - lastTyping.current > TYPING_INTERVAL_MS) {
      lastTyping.current = now;
      void api(`/api/conversations/${conversation.id}/typing`, { method: "POST" }).catch(() => undefined);
    }
  }

  const activeId = open && matches[active] ? `${listId}-${matches[active].id}` : undefined;

  return (
    <div className="relative shrink-0 border-t border-line bg-surface px-3 pt-3 pb-3 sm:px-5">
      {open && (
        <div className="absolute inset-x-3 bottom-full mb-2 overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-pop)] sm:inset-x-5">
          <p className="border-b border-line px-4 py-2 text-[11.5px] font-semibold tracking-wide text-muted uppercase">Canned replies</p>
          {matches.length === 0 ? (
            <p className="px-4 py-4 text-[13px] text-muted">
              {data?.replies.length ? "No reply matches that shortcut." : "No canned replies yet. "}
              {!data?.replies.length && (
                <Link href="/canned" className="font-semibold text-brand underline">
                  Create one
                </Link>
              )}
            </p>
          ) : (
            <ul id={listId} role="listbox" aria-label="Canned replies" className="max-h-64 overflow-y-auto py-1">
              {matches.map((reply, i) => (
                <li
                  key={reply.id}
                  id={`${listId}-${reply.id}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    choose(reply);
                  }}
                  onMouseEnter={() => setActive(i)}
                  className={cn("cursor-pointer px-4 py-2.5", i === active && "bg-brand-soft/70")}
                >
                  <p className="flex items-center gap-2 text-[13px] font-semibold">
                    <code className="rounded-md bg-subtle px-1.5 py-0.5 font-mono text-[11.5px] text-brand-strong">/{reply.shortcut}</code>
                    {reply.title}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-[12.5px] text-muted">{reply.body}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex items-end gap-2 rounded-2xl border border-line bg-surface p-1.5 shadow-card transition focus-within:border-brand focus-within:ring-4 focus-within:ring-[var(--ring)]"
      >
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Insert canned reply"
          aria-pressed={pickerForced}
          onClick={() => {
            setPickerForced((v) => !v);
            textarea.current?.focus();
          }}
        >
          <Zap className="size-[18px]" aria-hidden="true" />
        </Button>
        <label htmlFor={`${listId}-input`} className="sr-only">
          Reply to {conversation.visitor.name}
        </label>
        <textarea
          id={`${listId}-input`}
          ref={textarea}
          value={value}
          rows={1}
          maxLength={2000}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={`Reply to ${conversation.visitor.name.split(" ")[0]}…`}
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={activeId}
          aria-autocomplete="list"
          className="field-sizing-content max-h-40 min-h-9 flex-1 resize-none bg-transparent px-1 py-2 text-[14px] leading-5 placeholder:text-muted/80 focus:outline-none focus-visible:outline-none"
        />
        <Button type="submit" size="icon" aria-label="Send reply" disabled={!value.trim()}>
          <SendHorizontal className="size-[18px]" aria-hidden="true" />
        </Button>
      </form>
      <p className="mt-1.5 hidden px-1 text-[11.5px] text-muted sm:block">
        <kbd className="font-sans font-semibold">Enter</kbd> to send · <kbd className="font-sans font-semibold">Shift + Enter</kbd> for a new line ·{" "}
        <kbd className="font-sans font-semibold">/</kbd> for canned replies
      </p>
    </div>
  );
}
