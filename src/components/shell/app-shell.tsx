"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import useSWR, { SWRConfig } from "swr";
import { Avatar } from "@/components/ui/avatar";
import { ErrorState, LoadingState } from "@/components/ui/state-panel";
import { ToastProvider } from "@/components/ui/toast";
import { fetcher } from "@/lib/client/api";
import type { PublicAgent } from "@/lib/client/types";
import { cn } from "@/lib/cn";
import { AgentContext } from "./agent-context";
import { Logo } from "./logo";
import { NAV_ITEMS } from "./nav-items";
import { RealtimeProvider, useRealtime, type StreamStatus } from "./realtime-provider";

export function AppShell({ children }: { children: ReactNode }) {
  const { data, error, isLoading, mutate } = useSWR<{ agent: PublicAgent }>("/api/auth/me", fetcher);

  if (isLoading) return <LoadingState label="Loading your workspace…" className="h-dvh" />;
  if (error || !data) return <ErrorState className="h-dvh" title="Couldn't load your workspace" onRetry={() => mutate()} />;

  return (
    <SWRConfig value={{ fetcher, keepPreviousData: true }}>
      <AgentContext value={data.agent}>
        <RealtimeProvider meId={data.agent.id}>
          <ToastProvider>
            <div className="flex h-dvh overflow-hidden">
              <Sidebar agent={data.agent} />
              <main id="main" className="min-w-0 flex-1 overflow-y-auto pb-[68px] md:pb-0">
                {children}
              </main>
              <MobileNav />
            </div>
          </ToastProvider>
        </RealtimeProvider>
      </AgentContext>
    </SWRConfig>
  );
}

function useActive() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`);
}

function Sidebar({ agent }: { agent: PublicAgent }) {
  const isActive = useActive();
  const { status } = useRealtime();
  return (
    <aside className="hidden w-[232px] shrink-0 flex-col bg-sidebar px-3 py-5 md:flex">
      <Link href="/inbox" className="mb-8 px-2.5" aria-label="Go to inbox">
        <Logo />
      </Link>
      <nav aria-label="Main" className="grid gap-0.5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className={cn(
              "flex h-10 items-center gap-3 rounded-[10px] px-3 text-[13.5px] font-medium transition-colors",
              isActive(href) ? "bg-sidebar-active text-sidebar" : "text-sidebar-ink hover:bg-sidebar-hover hover:text-white",
            )}
          >
            <Icon className="size-[18px]" aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto grid gap-3">
        <ConnectionPill status={status} />
        <Link href="/account" className="flex items-center gap-3 rounded-xl px-2.5 py-2 hover:bg-sidebar-hover">
          <Avatar name={agent.name} size="sm" />
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-semibold text-white">{agent.name}</span>
            <span className="block truncate text-[11.5px] text-sidebar-ink capitalize">{agent.role}</span>
          </span>
        </Link>
      </div>
    </aside>
  );
}

const STATUS_COPY: Record<StreamStatus, { label: string; dot: string }> = {
  connecting: { label: "Connecting…", dot: "bg-accent" },
  live: { label: "Live", dot: "bg-[#7DDBA3]" },
  offline: { label: "Reconnecting…", dot: "bg-[#F4A29B]" },
};

function ConnectionPill({ status }: { status: StreamStatus }) {
  const { label, dot } = STATUS_COPY[status];
  return (
    <p role="status" data-testid="connection-status" data-status={status} className="mx-2.5 flex items-center gap-2 text-[12px] text-sidebar-ink">
      <span className={cn("size-2 rounded-full", dot, status === "live" && "shadow-[0_0_0_3px_rgb(125_219_163/0.2)]")} />
      {label}
    </p>
  );
}

function MobileNav() {
  const isActive = useActive();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {NAV_ITEMS.map(({ href, short, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive(href) ? "page" : undefined}
          className={cn("flex h-[60px] flex-col items-center justify-center gap-1 text-[11px] font-semibold", isActive(href) ? "text-brand" : "text-muted")}
        >
          <Icon className="size-5" aria-hidden="true" />
          {short}
        </Link>
      ))}
    </nav>
  );
}
