# hatable 💔

**Lovable? Hatable.** The roast engine for AI-built apps.

Paste a URL. Hatable renders it in a real browser, screenshots it, reads every word, scans the HTML for
vibe-coding fingerprints (builder subdomains, leftover builder scripts, purple gradient classes,
buzzword soup), and roasts it. The free roast runs on Claude Haiku; the $9 Full Report runs on Claude Opus.

## Stack

| Piece | What |
|---|---|
| App | Next.js 16 (App Router), Tailwind 4 |
| Hosting | Cloudflare Workers via [OpenNext](https://opennext.js.org/cloudflare) |
| Database | Cloudflare D1 (`migrations/`) |
| Screenshots | Cloudflare Browser Run (binding `BROWSER`), stored in R2 (`SHOTS`) |
| AI | Claude Haiku 5.5 (free roast), Claude Opus 5.5 (paid report), structured outputs |
| Payments | Stripe Checkout + webhook |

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
npm run deploy
```

Needs the Workers Paid plan ($5/mo): Next.js needs more than the free plan's 10 ms CPU per request.
Point a Stripe webhook at `https://<your-domain>/api/stripe/webhook` for `checkout.session.completed`.

## How it works

- `src/lib/capture.ts`: Browser Run snapshot (HTML + screenshot + markdown) → local Chrome → plain fetch
- `src/lib/fingerprints.ts`: deterministic vibe-code tells, shown as receipts and fed to the model
- `src/lib/ai/`: prompts, zod schemas, Claude calls, mock mode
- `src/lib/roasting.ts`: cache by URL, rate limits (per IP + global circuit breaker), roast + report pipelines
- Reports generate inside a held-open request with heartbeats (Workers can't run long jobs after responding)

## Cost guardrails

- `FREE_ROASTS_PER_IP_PER_DAY` (default 3) and `FREE_ROASTS_PER_DAY` (default 2000)
- Same URL within `ROAST_CACHE_HOURS` (default 24) returns the cached roast for free
- Set a spend limit in the Anthropic Console too
