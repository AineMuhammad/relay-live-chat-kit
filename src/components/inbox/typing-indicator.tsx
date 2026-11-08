export function TypingIndicator({ typing }: { typing?: { who: "visitor" | "agent"; name: string | null } }) {
  return (
    <div aria-live="polite" className="h-7 shrink-0 px-5">
      {typing && (
        <p data-testid="typing-indicator" className="flex items-center gap-2 text-[12px] text-muted">
          <span className="inline-flex gap-[3px] rounded-full bg-surface px-2 py-1.5 shadow-card" aria-hidden="true">
            {[0, 150, 300].map((delay) => (
              <span key={delay} className="typing-dot size-1.5 rounded-full bg-muted" style={{ animationDelay: `${delay}ms` }} />
            ))}
          </span>
          {typing.name ?? "Someone"} is typing…
        </p>
      )}
    </div>
  );
}
