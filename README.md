# hatable 💔

**Lovable? Hatable.** The roast engine for AI-built apps.

Paste a URL. Hatable renders it in a real browser, screenshots it, reads every word, scans the HTML for
vibe-coding fingerprints (builder subdomains, leftover builder scripts, purple gradient classes,
buzzword soup), and roasts it.

| Tier | Price | Model |
|---|---|---|
| Roast | free (3/day) | Claude Haiku 5.5 |
| Full Report | $9 one-time | Claude Opus 5.5 |
| Pro | $19/mo | Unlimited roasts, score history, weekly re-roasts, competitor compare, 10 agent walkthroughs (Claude Sonnet 5.5) |

## Stack

| Piece | What |
|---|---|
| App | Next.js 16 (App Router), Tailwind 4 |
| Hosting | Cloudflare Workers via [OpenNext](https://opennext.js.org/cloudflare) |
| Database | Cloudflare D1 (`migrations/`) |
| Screenshots | Cloudflare Browser Run (binding `BROWSER`), stored in R2 (`SHOTS`) |
| AI | Claude Haiku 5.5 (free roast), Claude Opus 5.5 (paid report), structured outputs |
| Payments | Stripe Checkout (one-time + subscription), billing portal, webhook |
| Login | Magic links via Resend, sessions in D1 |
| Agent | Claude Sonnet 5.5 driving Browser Run through Playwright, with code-level guardrails |
| Cron | Hourly trigger (worker.ts) re-roasts tracked sites weekly |

Pinned to Next.js 16.3.8: OpenNext 1.20.11 doesn't inline 16.4's new `preview-props.json` manifest yet.

## Run it locally

```bash
npm install
npm run db:migrate:local
npm run dev
```

With no keys set, everything works end to end in **mock mode**: local Chrome takes the screenshots,
D1/R2 are emulated locally, roasts are canned, and the $9 button unlocks for free. Add keys from
`.dev.vars.example` to `.env.local` to go live.

## Deploy to Cloudflare

```bash
npx wrangler login
npx wrangler d1 create hatable          # paste the id into wrangler.jsonc
npx wrangler r2 bucket create hatable-screenshots
npm run db:migrate:remote
npx wrangler secret put ANTHROPIC_API_KEY
npx wrangler secret put STRIPE_SECRET_KEY
npx wrangler secret put STRIPE_WEBHOOK_SECRET
npx wrangler secret put IP_HASH_SALT
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put CRON_SECRET
npm run deploy
```

Needs the Workers Paid plan ($5/mo): Next.js needs more than the free plan's 10 ms CPU per request.
Point a Stripe webhook at `https://<your-domain>/api/stripe/webhook` for `checkout.session.completed`,
`checkout.session.async_payment_succeeded`, and `customer.subscription.created/updated/deleted`.

## How it works

- `src/lib/capture.ts`: Browser Run snapshot (HTML + screenshot + markdown) → local Chrome → plain fetch
- `src/lib/fingerprints.ts`: deterministic vibe-code tells, shown as receipts and fed to the model
- `src/lib/ai/`: prompts, zod schemas, Claude calls, mock mode
- `src/lib/roasting.ts`: cache by URL, rate limits (per IP + global circuit breaker), roast + report pipelines
- Reports and walkthroughs run inside a held-open request with heartbeats (Workers can't run long jobs after responding)
- `src/lib/agent/`: the walkthrough agent. It acts on numbered elements, not pixels. Guardrails live in code, not just the prompt:
  read-only mode on unverified sites (no typing, no form submits), never payment fields or irreversible buttons,
  stays on-site, closes popups, stops at CAPTCHAs, blocks private-network requests
- `worker.ts` is the Worker entry: it wraps OpenNext, adds the cron handler, and hands `@cloudflare/playwright`
  to the app (it needs `cloudflare:workers`, which only Wrangler's bundler resolves)
- Re-roasts of tracked sites skip near-identical pages and anchor to the previous score, so history isn't noise

## Cost guardrails

- `FREE_ROASTS_PER_IP_PER_DAY` (default 3) and `FREE_ROASTS_PER_DAY` (default 2000)
- Same URL within `ROAST_CACHE_HOURS` (default 24) returns the cached roast for free
- Set a spend limit in the Anthropic Console too
