# Relay — embeddable live support chat starter kit

Relay is a production-ready starter for adding live support chat to any website. Visitors get a tiny, isolated chat bubble that drops into any site with one script tag. Your team gets a real-time inbox with assignment, canned replies and typing indicators, and offline agents get an email. It handles many sites from one dashboard, each with its own key, look and allowed origins. It is built on Next.js, Postgres and Server-Sent Events, with no extra realtime service to run or pay for.

<!-- Screenshots: replace the files in docs/screenshots with your own branding. -->
![Agent inbox](docs/screenshots/inbox.png)
![Chat widget on a demo storefront](docs/screenshots/widget.png)
![Site settings with live preview](docs/screenshots/site-settings.png)

## Features

- **One-tag widget**: vanilla TypeScript, ~6 KB gzipped, rendered in a shadow DOM so the host page's CSS never leaks in (tested against a deliberately hostile stylesheet).
- **Per-site appearance**: brand color, left or right position and greeting, edited with a live preview. Script-tag attributes can override them.
- **Anonymous visitors** whose conversations persist across page loads.
- **Real-time inbox** over Server-Sent Events: new chats, messages, read state and typing indicators in both directions.
- **Assignment** (assign to me or a teammate), **open/closed** status, filters (mine / unassigned / site) and search.
- **Canned replies**: type `/` in the composer, with `{{visitor_name}}`, `{{agent_name}}` and `{{site_name}}` placeholders.
- **Email alerts via Resend** when a visitor writes in and the right agent is offline, with a cooldown so nobody gets spammed.
- **Multi-site**: each site gets a key and an allowed-origin list (exact or `*.wildcard`), enforced on every widget API call.
- **Ordered, idempotent messaging**: per-conversation sequence numbers, retry-safe sends and reconnect catch-up.
- Responsive down to 375 px, keyboard accessible, with loading, empty and error states throughout.
- Tests: Vitest unit and integration tests (real Postgres) and Playwright end-to-end tests, all run in GitHub Actions CI.

## Stack

Next.js 16 (App Router) · TypeScript (strict) · Tailwind CSS 4 · PostgreSQL + Drizzle ORM · zod · SWR · Resend · esbuild (widget) · Vitest · Playwright. Deploys to Vercel with Neon Postgres.

## Quickstart

You need Node 22+ and Docker (for the local Postgres).

```bash
git clone <your-repo-url> relay && cd relay
npm install
cp .env.example .env          # works as-is for local development
docker compose up -d          # Postgres on localhost:5436 (+ a livechat_test database)
npm run db:migrate
npm run db:seed               # demo agents, sites, conversations and canned replies
npm run dev
```

- Dashboard: http://localhost:3000. Sign in as `maya@demo.dev` / `demo-password` (admin), or `leo@demo.dev` / `priya@demo.dev`.
- Demo storefront with the widget: http://localhost:3000/demo. Open it in another window and chat with yourself.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Builds the widget once, then starts Next.js in dev mode |
| `npm run dev:widget` | Rebuilds `public/widget.js` on every change (run alongside `dev` while working on the widget) |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm test` | Vitest unit + integration tests (needs `TEST_DATABASE_URL`) |
| `npm run test:e2e` | Playwright end-to-end tests (builds the app, uses `TEST_DATABASE_URL`) |
| `npm run db:generate` | Generate a migration after editing `src/db/schema.ts` |
| `npm run db:migrate` / `npm run db:seed` | Apply migrations / reset and load demo data |
| `npm run db:create-admin -- --name … --email … --password …` | Create an admin on a fresh database |

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | yes | Postgres connection string used by the app (Neon's pooled URL is fine). |
| `DATABASE_URL_UNPOOLED` | on Neon | Direct connection used for `LISTEN/NOTIFY`. Falls back to `DATABASE_URL`. |
| `AUTH_SECRET` | yes | 32+ random characters used to sign session cookies. `openssl rand -base64 32` |
| `APP_URL` | yes | Public URL of the dashboard, used in email links. |
| `RESEND_API_KEY` | no | Resend API key. Without it, notification emails are printed to the server log. |
| `EMAIL_FROM` | no | Sender, e.g. `Support <support@yourdomain.com>` (must be a domain verified in Resend). |
| `TEST_DATABASE_URL` | tests | Database for unit/integration/e2e tests. Its name **must** end in `_test`. |

## Deploying to Vercel

1. Push the repository to GitHub and **import it in Vercel** (framework preset: Next.js).
2. In the project's **Storage** tab, add **Neon Postgres** from the Marketplace. It sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED` for you.
3. Add `AUTH_SECRET`, `APP_URL` (your production URL), `RESEND_API_KEY` and `EMAIL_FROM` under **Settings → Environment Variables**.
4. Run the migrations against the new database and create your first admin. Use the Neon connection string from the Vercel Storage tab:
   ```bash
   DATABASE_URL="postgres://…neon.tech/…" npm run db:migrate
   DATABASE_URL="postgres://…neon.tech/…" npm run db:create-admin -- --name "Your Name" --email you@company.com --password "a-long-password"
   ```
   To migrate on every deploy instead, set the project's Build Command to `npm run db:migrate && npm run build`. Don't run `db:seed` against production: it wipes the database.
5. Deploy. Add a site in **Sites**, list your website's origins, and paste the snippet before `</body>`.

Realtime streams run on the default Node.js runtime (Fluid Compute). They close themselves before the 300 s function limit, and browsers reconnect without missing messages.

## Project structure

```
├─ widget/                    Embeddable widget (vanilla TS → public/widget.js)
│  ├─ src/index.ts            Boot: reads data-* attrs, loads session, mounts
│  ├─ src/chat-widget.ts      UI, outbox, SSE client
│  └─ src/styles.ts           All widget CSS (shadow DOM)
├─ src/
│  ├─ app/
│  │  ├─ (dashboard)/         Inbox, Sites, Canned replies, Team, Account
│  │  ├─ api/widget/          Public widget API (origin-checked, CORS)
│  │  ├─ api/…                Agent API (session-checked)
│  │  ├─ login/  demo/        Sign-in page, demo storefront
│  │  └─ globals.css          Design tokens (CSS variables)
│  ├─ components/             UI primitives, shell, inbox, sites, …
│  ├─ db/                     Drizzle schema, client, migrations runner, seed
│  ├─ lib/                    env, http helpers, zod schemas, auth, realtime (SSE + LISTEN/NOTIFY), email
│  ├─ server/                 Business logic: messages, conversations, sites, visitors, notifications
│  ├─ shared/                 Pure code shared by server, dashboard and widget (origins, ordering, colors)
│  └─ proxy.ts                Redirects signed-out users to /login
├─ drizzle/                   SQL migrations
├─ tests/unit | integration | e2e
├─ docker-compose.yml         Local Postgres (+ test database)
└─ .github/workflows/ci.yml   Lint, typecheck, tests, build, e2e
```

## Customising

- **Brand and colors**: rename the product in `src/config/brand.ts`. Every dashboard color is a CSS variable at the top of `src/app/globals.css` (`--brand`, `--accent`, `--sidebar`, …). Change them and the whole UI follows. The font is set in `src/app/layout.tsx`.
- **Widget look**: per-site color, position and greeting live in the dashboard. Deeper changes (radius, shadows, sizes, copy) are in `widget/src/styles.ts` and `widget/src/chat-widget.ts`. Keep units in `px`. Script-tag overrides:
  ```html
  <script src="https://your-app.com/widget.js" data-site-key="lc_…" data-color="#2E4A8B"
          data-position="bottom-left" data-greeting="Hi! Ask us anything." async></script>
  ```
  Open it from your own UI with `window.LiveChat.open()`.
- **Notification rules**: `ONLINE_WINDOW_MS`, `NOTIFY_COOLDOWN_MS` and `pickRecipients()` in `src/server/notifications.ts`. The email template is `newMessageEmail()` in `src/lib/email.ts`.
- **Canned reply placeholders**: add a variable in `src/shared/canned.ts` and pass its value from `src/components/inbox/composer.tsx`.
- **Validation and limits**: every input schema is in `src/lib/validation.ts` (message length, origin rules, …).
- **Data model**: edit `src/db/schema.ts`, run `npm run db:generate`, then `npm run db:migrate`.
- **Auth**: everything goes through `requireAgent()` / `requireAdmin()` in `src/lib/auth/current-agent.ts`. Replace those to plug in another provider.

See [DECISIONS.md](DECISIONS.md) for the reasoning behind the main design choices.

## License

See [LICENSE.md](LICENSE.md).
