# Decisions

Choices made where the brief left room. Each one is easy to revisit; the "where" column points at the code.

## Architecture

| Decision | Why | Where |
| --- | --- | --- |
| One Next.js app; the widget is a separate TypeScript entry bundled by esbuild into `public/widget.js`. | One deploy, one domain to allow-list, and the widget can import the same pure modules (`src/shared`) as the server. The bundle is ~6 KB gzipped (budget 30 KB, enforced by a unit test). | `widget/`, `widget/build.mjs` |
| Email + password auth with scrypt hashes and a signed JWT cookie (`jose`), no auth framework. | Small surface that buyers can read in two files and swap for Clerk/Auth.js later. | `src/lib/auth/` |
| Two roles: **admin** (manages sites and team) and **agent** (answers chats, manages canned replies). | Sites and allowed origins are security settings. | `requireAdmin()` |
| Dashboard pages are client components fed by JSON route handlers through SWR. `proxy.ts` only does an optimistic cookie check; every API route verifies the session. | The inbox is a live, event-driven app; route handlers are also the single zod-validated server boundary. Pages set `instant = false` because Next 16 Cache Components cannot prerender a session-gated shell. | `src/app/(dashboard)`, `src/app/api` |
| The product is called **Relay** in one place. | Placeholder brand for buyers to rename. | `src/config/brand.ts` |

## Realtime

| Decision | Why | Where |
| --- | --- | --- |
| Server-Sent Events, fanned out across server instances with Postgres `LISTEN/NOTIFY`. | No extra infrastructure: works locally, in CI and on Vercel + Neon. Each instance keeps one listening connection (Neon: the *unpooled* URL). | `src/lib/realtime/` |
| NOTIFY payloads only carry ids and a `seq`; subscribers read rows from the database. | Postgres caps payloads at 8 KB, and reading by cursor is what makes delivery ordered and gap-free. | `src/app/api/widget/stream` |
| Streams close themselves after 270 s and the browser reconnects (with `Last-Event-ID` / `after=`). The visitor stream also re-reads every 20 s. | Fits Vercel's 300 s function limit; the re-read covers a NOTIFY missed during a listener reconnect. | `src/lib/realtime/sse.ts` |
| One dashboard stream per tab carries every conversation's events. | Simple; fine for teams of tens of agents. Shard by site if you outgrow it. | `src/app/api/stream` |
| Typing indicators are ephemeral events, sent at most every 2.5 s and shown for 4 s. | Never stored. | composer / widget |

## Message ordering

- Each conversation has a `last_seq` counter. Appending a message locks the conversation row (`SELECT … FOR UPDATE`), so sequence numbers are gap-free and commit in order.
- Every send carries a client-generated `clientId`; retries return the existing message instead of duplicating it.
- Both clients send one message at a time (an outbox queue), so the server order matches the order people typed. A visitor's first send mints their token, and queued sends wait for it.
- Clients merge by `seq` and swap optimistic messages for confirmed ones by `clientId` (`src/shared/ordering.ts`).

## Visitors and conversations

- Visitors are anonymous. A visitor row is created on their **first message**, not on page view, so browsing does not fill the database. The random token lives in `localStorage` per site key; only its SHA-256 is stored. Each visitor gets a friendly pseudonym ("Amber Falcon").
- One conversation thread per visitor. A visitor message on a closed thread reopens it. Closing/reopening adds a system line that the visitor also sees.
- The unread counter is per conversation (shared by the team), not per agent.

## Multi-site and origin enforcement

- Site keys (`lc_…`) are public identifiers. Origins are what protect a site. Keys can be rotated.
- Allowed origins are exact (`https://shop.example.com`) or subdomain wildcards (`https://*.example.com`, which does not match the apex). Scheme and port must match.
- Requests without an `Origin` header are rejected, except same-origin requests identified by `Sec-Fetch-Site: same-origin` (browsers omit `Origin` on same-origin GETs, e.g. the `/demo` page).
- Rejections carry no CORS headers, so a page on a disallowed origin cannot read anything back.
- The visitor token is passed to the event stream as a query parameter because `EventSource` cannot send headers. The token is random, scoped to one site, and only accepted from that site's allowed origins.

## Widget

- Rendered in an **open** shadow root (inspectable by integrators and tests). Isolation comes from `:host { all: initial !important }`: important declarations inside a shadow tree beat the page's important rules. All units are `px`, so `html { font-size }` cannot rescale it.
- The host element is appended to `<html>`, not `<body>`, so a transformed or filtered `<body>` cannot break `position: fixed`.
- Color, position and greeting come from the dashboard and can be overridden with `data-color`, `data-position` and `data-greeting` on the script tag. `window.LiveChat.open() / close() / toggle()` are exposed.
- On phones (≤480 px) the panel opens full screen.

## Notifications

- An agent counts as online while a dashboard tab is open (presence ping every 20 s, 60 s window).
- On a visitor message: if the conversation is assigned, email the assignee only when they are offline. If it is unassigned, email every offline agent, unless someone is online to pick it up.
- At most one email per conversation every 10 minutes. The cooldown is claimed atomically, so parallel messages cannot send duplicates. Each agent can turn emails off.
- Without `RESEND_API_KEY`, emails are printed to the server log, so local development needs no account.

## Limits and scope

- Messages are capped at 2,000 characters. The inbox shows the 200 most recent conversations per filter; a thread loads its latest 500 messages. Pagination is a natural extension.
- No built-in rate limiting. Add a Vercel Firewall rate-limit rule on `/api/widget/*`, or put a limiter in `widgetRoute()`.
- Admins add teammates with a temporary password. There are no invite emails and no password reset.
- Light theme only. All colors are CSS variables in `src/app/globals.css`, so a dark theme is one `@media` block away.
- `npm run db:seed` **wipes** all tables before loading demo data and refuses to run with `NODE_ENV=production`.

## Tests

- Vitest `unit` project: pure logic, no database.
- Vitest `integration` project: real Postgres via `TEST_DATABASE_URL`. A guard refuses any database whose name does not end in `_test`.
- Playwright builds a production server into `.next-e2e` (port 3100), so it never clashes with `npm run dev`. It serves "customer" pages from a second origin (`localhost:4100`). `127.0.0.1:4100` is the same server under an origin that is **not** allowed, which exercises origin enforcement in a real browser.
