import { sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { hashPassword } from "@/lib/auth/password";
import { randomToken, sha256 } from "@/server/tokens";
import { visitorDisplayName } from "@/server/visitor-names";
import * as schema from "./schema";

export const DEMO_PASSWORD = "demo-password";
export const DEMO_SITE_KEYS = { juniper: "lc_demo_juniper", fieldnote: "lc_demo_fieldnote" } as const;

type Line = [author: "visitor" | "agent" | "system", body: string, minutesAgo: number];

interface ConversationSpec {
  site: keyof typeof DEMO_SITE_KEYS;
  assignee?: "maya" | "leo" | "priya";
  status: "open" | "closed";
  page: string;
  unread: number;
  lines: Line[];
}

const CONVERSATIONS: ConversationSpec[] = [
  {
    site: "juniper",
    status: "open",
    page: "https://shop.juniper-coffee.example/orders/4821",
    unread: 2,
    lines: [
      ["visitor", "Hi! My order #4821 says delivered but there's nothing on my porch.", 14],
      ["visitor", "The tracking photo shows a green door — mine is blue 😅", 13],
    ],
  },
  {
    site: "juniper",
    assignee: "maya",
    status: "open",
    page: "https://shop.juniper-coffee.example/account/subscription",
    unread: 1,
    lines: [
      ["visitor", "Can I pause my subscription for a month? Travelling in December.", 95],
      ["agent", "Absolutely! You can pause for up to 8 weeks from Account → Subscription. Want me to do it for you?", 92],
      ["visitor", "Yes please — skip the Dec 3 and Dec 17 deliveries.", 90],
      ["agent", "Done ✅ Your next box ships January 7. Anything else?", 88],
      ["visitor", "Perfect. Does the discount stay on my account while paused?", 6],
    ],
  },
  {
    site: "juniper",
    assignee: "leo",
    status: "open",
    page: "https://shop.juniper-coffee.example/products/kenya-kiambu",
    unread: 0,
    lines: [
      ["visitor", "What grind would you recommend for the Kenya Kiambu in an AeroPress?", 240],
      ["agent", "Medium-fine — a bit coarser than espresso. Start with 15 g, 220 g water at 92 °C, 1:45 steep.", 236],
      ["visitor", "Amazing, thank you! Can you pre-grind it for me?", 234],
      ["agent", "We can! Pick “AeroPress” under Grind on the product page before adding to cart.", 231],
    ],
  },
  {
    site: "fieldnote",
    status: "open",
    page: "https://docs.fieldnote.example/api/rate-limits",
    unread: 1,
    lines: [["visitor", "Are API rate limits per key or per workspace? I'm hitting 429s with two services.", 38]],
  },
  {
    site: "fieldnote",
    assignee: "priya",
    status: "open",
    page: "https://docs.fieldnote.example/guides/sso",
    unread: 0,
    lines: [
      ["visitor", "We're setting up SAML SSO with Okta. The ACS URL in the docs 404s.", 320],
      ["agent", "Thanks for flagging! The ACS URL is now https://auth.fieldnote.example/saml/acs — fixing the docs today.", 310],
      ["visitor", "That worked. Do we need to re-upload the metadata XML?", 300],
      ["agent", "No re-upload needed. Users will be prompted on next sign-in.", 296],
    ],
  },
  {
    site: "juniper",
    assignee: "maya",
    status: "closed",
    page: "https://shop.juniper-coffee.example/wholesale",
    unread: 0,
    lines: [
      ["visitor", "Do you do wholesale for cafés? We go through about 20 kg a week.", 60 * 26],
      ["agent", "We do! I've sent our wholesale price list to your email — tiered from 10 kg/week.", 60 * 26 - 8],
      ["visitor", "Got it, thanks Maya!", 60 * 26 - 10],
      ["system", "Maya Okafor closed the conversation", 60 * 26 - 9],
    ],
  },
  {
    site: "fieldnote",
    assignee: "leo",
    status: "closed",
    page: "https://docs.fieldnote.example/billing",
    unread: 0,
    lines: [
      ["visitor", "Could I get a copy of the October invoice with our VAT number on it?", 60 * 50],
      ["agent", "Sure — reissued and sent to billing@ your domain. It includes VAT ID GB123456789.", 60 * 50 - 12],
      ["system", "Leo Brandt closed the conversation", 60 * 50 - 11],
    ],
  },
  {
    site: "juniper",
    status: "open",
    page: "https://shop.juniper-coffee.example/gift-cards",
    unread: 1,
    lines: [["visitor", "Can gift cards be scheduled to send on a specific date?", 3]],
  },
];

const CANNED = [
  { shortcut: "hello", title: "Warm greeting", body: "Hi {{visitor_name}}! I'm {{agent_name}} from {{site_name}}. How can I help today?" },
  { shortcut: "shipping", title: "Shipping times", body: "Orders ship within 1 business day. Standard delivery takes 2–4 days and you'll get a tracking link by email." },
  { shortcut: "refund", title: "Refund policy", body: "No problem — we offer full refunds within 30 days. I've started that for you; you'll see it in 3–5 business days." },
  { shortcut: "hours", title: "Support hours", body: "Our team is online Monday–Friday, 8am–6pm CET. Outside those hours we reply by email within a day." },
  { shortcut: "missing", title: "Missing package", body: "Sorry about that! I've opened a trace with the carrier and will send a replacement if it isn't found within 48 hours." },
  { shortcut: "bye", title: "Wrap up", body: "Glad I could help, {{visitor_name}}! If anything else comes up, just send a message here." },
];

/** Wipes every table and loads the demo workspace. Only ever run against dev/test databases. */
export async function seedDemoData(db: NodePgDatabase<typeof schema>) {
  await db.execute(
    sql`TRUNCATE ${schema.messages}, ${schema.conversations}, ${schema.visitors}, ${schema.cannedReplies}, ${schema.sites}, ${schema.agents} CASCADE`,
  );

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const [maya, leo, priya] = await db
    .insert(schema.agents)
    .values([
      { name: "Maya Okafor", email: "maya@demo.dev", role: "admin", passwordHash },
      { name: "Leo Brandt", email: "leo@demo.dev", role: "agent", passwordHash },
      { name: "Priya Raman", email: "priya@demo.dev", role: "agent", passwordHash },
    ])
    .returning();
  const team = { maya, leo, priya };

  const [juniper, fieldnote] = await db
    .insert(schema.sites)
    .values([
      {
        name: "Juniper Coffee Co.",
        publicKey: DEMO_SITE_KEYS.juniper,
        allowedOrigins: ["http://localhost:3000", "https://*.juniper-coffee.example"],
        color: "#1F5E4B",
        position: "bottom-right",
        greeting: "Hey there! Questions about beans, brewing or an order? We usually reply in a few minutes.",
      },
      {
        name: "Fieldnote Docs",
        publicKey: DEMO_SITE_KEYS.fieldnote,
        allowedOrigins: ["http://localhost:3000", "https://docs.fieldnote.example"],
        color: "#A8471F",
        position: "bottom-left",
        greeting: "Stuck on something in the docs? Ask away — a real human will answer.",
      },
    ])
    .returning();
  const siteFor = { juniper, fieldnote };

  const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000);

  for (const spec of CONVERSATIONS) {
    const token = randomToken();
    const first = spec.lines[0][2];
    const last = spec.lines[spec.lines.length - 1];
    const [visitor] = await db
      .insert(schema.visitors)
      .values({
        siteId: siteFor[spec.site].id,
        tokenHash: sha256(token),
        displayName: visitorDisplayName(token),
        lastPageUrl: spec.page,
        userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 Safari/17.5",
        lastSeenAt: minutesAgo(last[2]),
        createdAt: minutesAgo(first + 2),
      })
      .returning();

    const lastHuman = [...spec.lines].reverse().find(([author]) => author !== "system")!;
    const [conversation] = await db
      .insert(schema.conversations)
      .values({
        siteId: siteFor[spec.site].id,
        visitorId: visitor.id,
        status: spec.status,
        assigneeId: spec.assignee ? team[spec.assignee].id : null,
        lastSeq: spec.lines.length,
        lastMessageAt: minutesAgo(last[2]),
        lastMessagePreview: lastHuman[1],
        unreadCount: spec.unread,
        closedAt: spec.status === "closed" ? minutesAgo(last[2]) : null,
        createdAt: minutesAgo(first),
      })
      .returning();

    await db.insert(schema.messages).values(
      spec.lines.map(([author, body, ago], i) => ({
        conversationId: conversation.id,
        seq: i + 1,
        author,
        body,
        agentId: author === "agent" && spec.assignee ? team[spec.assignee].id : null,
        createdAt: minutesAgo(ago),
      })),
    );
  }

  await db.insert(schema.cannedReplies).values(CANNED);
  return { agents: team, sites: siteFor };
}
