"use client";

import { useLayoutEffect, useRef } from "react";
import { formatDay, formatTime } from "@/lib/client/format";
import type { DisplayMessage } from "@/lib/client/types";
import { cn } from "@/lib/cn";

interface Group {
  day: string;
  items: { message: DisplayMessage; first: boolean }[];
}

function group(messages: DisplayMessage[]): Group[] {
  const groups: Group[] = [];
  let previous: DisplayMessage | undefined;
  for (const message of messages) {
    const day = formatDay(message.createdAt);
    if (groups.at(-1)?.day !== day) {
      groups.push({ day, items: [] });
      previous = undefined;
    }
    const first = !previous || previous.author !== message.author || previous.authorName !== message.authorName;
    groups.at(-1)!.items.push({ message, first });
    previous = message;
  }
  return groups;
}

export function MessageList({ messages, onRetry }: { messages: DisplayMessage[]; onRetry: (message: DisplayMessage) => void }) {
  const scroller = useRef<HTMLDivElement>(null);
  const stick = useRef(true);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  return (
    <div
      ref={scroller}
      onScroll={(e) => {
        const el = e.currentTarget;
        stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
      }}
      role="log"
      aria-label="Messages"
      data-testid="message-list"
      className="min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-6"
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-1">
        {group(messages).map(({ day, items }) => (
          <div key={day} className="flex flex-col gap-1">
            <div className="my-3 flex items-center gap-3 text-[11.5px] font-semibold tracking-wide text-muted uppercase">
              <span className="h-px flex-1 bg-line" />
              {day}
              <span className="h-px flex-1 bg-line" />
            </div>
            {items.map(({ message, first }) => (
              <MessageBubble key={message.clientId ?? message.id} message={message} first={first} onRetry={onRetry} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function MessageBubble({ message, first, onRetry }: { message: DisplayMessage; first: boolean; onRetry: (m: DisplayMessage) => void }) {
  if (message.author === "system") {
    return (
      <p className="my-2 self-center rounded-full bg-subtle px-3 py-1 text-[12px] text-muted" data-testid="system-message">
        {message.body} · {formatTime(message.createdAt)}
      </p>
    );
  }
  const mine = message.author === "agent";
  return (
    <div className={cn("flex max-w-[85%] flex-col sm:max-w-[70%]", mine ? "items-end self-end" : "items-start self-start", first && "mt-3")}>
      {first && (
        <p className="mb-1 px-1 text-[11.5px] text-muted">
          <span className="font-semibold text-ink-soft">{message.authorName}</span> · {formatTime(message.createdAt)}
        </p>
      )}
      <div
        data-testid="message"
        data-author={message.author}
        className={cn(
          "rounded-2xl px-3.5 py-2.5 text-[14px] leading-relaxed break-words whitespace-pre-wrap",
          mine ? "rounded-br-md bg-brand text-on-brand" : "rounded-bl-md border border-line bg-surface text-ink shadow-card",
          message.status === "sending" && "opacity-70",
        )}
      >
        {message.body}
      </div>
      {message.status === "failed" && (
        <p role="alert" className="mt-1 px-1 text-[12px] font-medium text-danger">
          Not sent ·{" "}
          <button className="underline underline-offset-2" onClick={() => onRetry(message)}>
            Retry
          </button>
        </p>
      )}
    </div>
  );
}
