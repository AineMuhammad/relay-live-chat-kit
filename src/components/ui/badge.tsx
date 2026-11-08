import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const tones = {
  neutral: "bg-subtle text-ink-soft",
  brand: "bg-brand-soft text-brand-strong",
  accent: "bg-accent-soft text-on-accent",
  danger: "bg-danger-soft text-danger",
};

export function Badge({ tone = "neutral", className, children }: { tone?: keyof typeof tones; className?: string; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}
