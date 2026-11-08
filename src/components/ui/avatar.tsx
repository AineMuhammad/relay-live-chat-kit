import { cn } from "@/lib/cn";

const TONES = [
  "bg-[#E3EEE8] text-[#1F5E4B]",
  "bg-[#FBEFD9] text-[#7A4B08]",
  "bg-[#F6E4DA] text-[#8A3A17]",
  "bg-[#E6E9F2] text-[#36457A]",
  "bg-[#EDE5F0] text-[#6A3A78]",
  "bg-[#E2EFEF] text-[#1D5F63]",
];

function toneFor(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return TONES[hash % TONES.length];
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

export function Avatar({ name, size = "md", online, className }: { name: string; size?: "xs" | "sm" | "md" | "lg"; online?: boolean; className?: string }) {
  const dims = { xs: "size-5 text-[9px]", sm: "size-7 text-[11px]", md: "size-9 text-[13px]", lg: "size-12 text-base" }[size];
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <span aria-hidden="true" className={cn("inline-grid place-items-center rounded-full font-bold", dims, toneFor(name))}>
        {initials(name)}
      </span>
      {online !== undefined && (
        <span
          className={cn("absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-surface", online ? "bg-success" : "bg-line-strong")}
          aria-label={online ? "Online" : "Offline"}
          role="img"
        />
      )}
    </span>
  );
}
