import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { Logo } from "@/components/shell/logo";
import { brand } from "@/config/brand";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-sidebar p-12 text-white lg:flex lg:flex-col">
        <Logo />
        <ChatIllustration />
        <div className="relative z-10 max-w-md">
          <p className="text-[32px] leading-[1.15] font-bold tracking-tight">Every visitor question, answered while they&apos;re still on the page.</p>
          <p className="mt-4 text-[15px] leading-relaxed text-sidebar-ink">{brand.tagline}. Real-time inbox, assignment, canned replies and email alerts when you step away.</p>
        </div>
      </aside>
      <main className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-[380px]">
          <div className="mb-8 lg:hidden">
            <Logo tone="dark" />
          </div>
          <h1 className="text-[26px] font-bold tracking-tight">Welcome back</h1>
          <p className="mt-1.5 text-[14px] text-muted">Sign in to your support inbox.</p>
          <Suspense>
            <LoginForm showDemoHint={process.env.NODE_ENV !== "production"} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

function ChatIllustration() {
  return (
    <div aria-hidden="true" className="relative mx-auto my-auto grid w-full max-w-md gap-3 py-12">
      <div className="pointer-events-none absolute -top-24 -right-24 size-[420px] rounded-full bg-brand/40 blur-3xl" />
      <div className="relative ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-md bg-accent px-4 py-3 text-[14px] font-medium text-on-accent shadow-xl">
        Does the Kenya roast work in an AeroPress?
      </div>
      <div className="relative w-fit max-w-[80%] rounded-2xl rounded-bl-md bg-white/10 px-4 py-3 text-[14px] text-white ring-1 ring-white/10 backdrop-blur">
        Absolutely — go medium-fine, 15 g to 220 g of water. ☕️
      </div>
      <div className="relative flex w-fit items-center gap-1.5 rounded-full bg-white/10 px-3 py-2 ring-1 ring-white/10">
        {[0, 150, 300].map((d) => (
          <span key={d} className="typing-dot size-1.5 rounded-full bg-white/70" style={{ animationDelay: `${d}ms` }} />
        ))}
      </div>
    </div>
  );
}
