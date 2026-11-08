import { brand } from "@/config/brand";
import { cn } from "@/lib/cn";

export function Logo({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="relative grid size-8 place-items-center rounded-[10px] bg-brand shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)]">
        <svg viewBox="0 0 24 24" className="size-[18px] text-white" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <path d="M5 16V9a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2a4 4 0 0 1-4 4H10l-5 4" />
        </svg>
        <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-accent ring-2 ring-sidebar" />
      </span>
      <span className={cn("text-[17px] font-bold tracking-tight", tone === "light" ? "text-white" : "text-ink")}>{brand.name}</span>
    </span>
  );
}
