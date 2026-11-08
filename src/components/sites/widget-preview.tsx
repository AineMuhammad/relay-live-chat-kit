import { MessageCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import { readableTextColor } from "@/shared/color";

/** A static mock of the widget so admins can see appearance changes before saving. */
export function WidgetPreview({ name, color, position, greeting }: { name: string; color: string; position: "bottom-right" | "bottom-left"; greeting: string }) {
  const onBrand = readableTextColor(color);
  const left = position === "bottom-left";
  return (
    <div aria-label="Widget preview" role="img" className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      <div className="flex items-center gap-1.5 border-b border-line bg-subtle px-3 py-2">
        {["#E8705F", "#E9B949", "#68B984"].map((c) => (
          <span key={c} className="size-2.5 rounded-full" style={{ background: c }} />
        ))}
        <span className="ml-3 h-4 flex-1 rounded-md bg-surface" />
      </div>
      <div className="relative h-[360px] bg-[linear-gradient(180deg,var(--canvas),var(--surface))] p-4">
        <div className="grid gap-2 opacity-60">
          <span className="h-3 w-1/3 rounded bg-line" />
          <span className="h-2.5 w-2/3 rounded bg-line/70" />
          <span className="h-2.5 w-1/2 rounded bg-line/70" />
        </div>
        <div className={cn("absolute bottom-4 flex flex-col gap-3", left ? "left-4 items-start" : "right-4 items-end")}>
          <div className="w-[230px] overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-pop)]">
            <div className="flex items-center gap-2 px-3 py-3" style={{ background: color, color: onBrand }}>
              <span className="grid size-7 place-items-center rounded-lg bg-white/20 text-[12px] font-bold">{name.charAt(0) || "?"}</span>
              <span className="min-w-0">
                <span className="block truncate text-[12.5px] font-semibold">{name || "Your site"}</span>
                <span className="block text-[10.5px] opacity-80">Typically replies in minutes</span>
              </span>
            </div>
            <div className="bg-[#F4F2EC] px-3 py-3">
              <p className="w-fit max-w-[90%] rounded-xl rounded-bl-sm border border-line bg-surface px-2.5 py-2 text-[11.5px] leading-snug text-ink">{greeting || "…"}</p>
              <p className="mt-2 ml-auto w-fit rounded-xl rounded-br-sm px-2.5 py-2 text-[11.5px]" style={{ background: color, color: onBrand }}>
                Hi! Quick question 👋
              </p>
            </div>
            <div className="border-t border-line px-3 py-2.5">
              <span className="block h-7 rounded-lg border border-line" />
            </div>
          </div>
          <span className="grid size-12 place-items-center rounded-full shadow-lg" style={{ background: color, color: onBrand }}>
            <MessageCircle className="size-5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </div>
  );
}
