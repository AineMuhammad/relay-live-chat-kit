import type { Metadata } from "next";
import Link from "next/link";
import { EmbedWidget } from "@/components/demo/embed-widget";

export const metadata: Metadata = { title: "Widget demo" };

const PRODUCTS = [
  { name: "Kenya Kiambu", notes: "Blackcurrant · grapefruit · cane sugar", price: "$19", tone: "#8A3A17" },
  { name: "Colombia Huila", notes: "Red apple · caramel · cocoa", price: "$17", tone: "#1F5E4B" },
  { name: "Ethiopia Guji", notes: "Peach · jasmine · bergamot", price: "$21", tone: "#7A4B08" },
];

export default function DemoPage() {
  return (
    <div className="min-h-dvh bg-[#FBF8F2] text-[#2A1E14]">
      <div className="bg-[#2A1E14] px-4 py-2 text-center text-[12.5px] text-[#F3E7D3]">
        This is a demo storefront with the chat widget embedded. Open the{" "}
        <Link href="/inbox" target="_blank" className="font-semibold underline">
          inbox
        </Link>{" "}
        in another tab and say hi from the bubble ↘
      </div>
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-6 sm:px-8">
        <p className="text-[18px] font-bold tracking-tight">Juniper Coffee Co.</p>
        <nav className="hidden gap-6 text-[14px] font-medium sm:flex" aria-label="Store">
          <span>Shop</span>
          <span>Subscriptions</span>
          <span>Brew guides</span>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-24 sm:px-8">
        <section className="grid items-center gap-8 py-10 md:grid-cols-2">
          <div>
            <p className="text-[13px] font-semibold tracking-widest text-[#8A3A17] uppercase">Small-batch roasters</p>
            <h1 className="mt-3 text-[40px] leading-[1.05] font-bold tracking-tight sm:text-[52px]">Coffee worth slowing down for.</h1>
            <p className="mt-4 max-w-md text-[16px] leading-relaxed text-[#6B5A4A]">Single-origin beans roasted every Tuesday and shipped the same week. Questions about grind or brewing? Ask us in the chat.</p>
          </div>
          <div className="aspect-[4/3] rounded-3xl bg-[radial-gradient(circle_at_30%_30%,#C9A27A,#6B4226_60%,#2A1E14)] shadow-2xl" aria-hidden="true" />
        </section>
        <section aria-label="Products" className="grid gap-5 sm:grid-cols-3">
          {PRODUCTS.map((p) => (
            <article key={p.name} className="rounded-2xl border border-[#EADFCD] bg-white p-5">
              <div className="mb-4 aspect-square rounded-xl" style={{ background: `linear-gradient(140deg, ${p.tone}, #2A1E14)` }} aria-hidden="true" />
              <h2 className="text-[16px] font-semibold">{p.name}</h2>
              <p className="mt-1 text-[13px] text-[#6B5A4A]">{p.notes}</p>
              <p className="mt-3 text-[15px] font-bold">{p.price}</p>
            </article>
          ))}
        </section>
      </main>
      <EmbedWidget defaultKey="lc_demo_juniper" />
    </div>
  );
}
