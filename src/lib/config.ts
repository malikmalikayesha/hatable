import "server-only";

/*
 * On Cloudflare, Worker vars and secrets are copied into process.env per request,
 * so every value here is read lazily (getters), never at module load.
 */

type Effort = "low" | "medium" | "high" | "xhigh" | "max";

const env = (name: string) => process.env[name] ?? "";

function int(name: string, fallback: number): number {
  const n = Number.parseInt(env(name), 10);
  return Number.isFinite(n) ? n : fallback;
}

function effort(name: string, fallback: Effort): Effort {
  const raw = env(name);
  return raw === "low" || raw === "medium" || raw === "high" || raw === "xhigh" || raw === "max" ? raw : fallback;
}

const isProd = process.env.NODE_ENV === "production";

export const config = {
  isProd,
  /** True inside a deployed Worker (or `wrangler dev`), false under `next dev`. */
  get onWorkers() {
    return typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
  },
  get appUrl() {
    return (env("NEXT_PUBLIC_APP_URL") || "http://localhost:3000").replace(/\/$/, "");
  },

  ai: {
    /** "mock" returns canned roasts so the UI can be developed without an API key. */
    get mode(): "mock" | "live" {
      if (env("AI_MODE") === "mock") return "mock";
      const hasKey = Boolean(env("ANTHROPIC_API_KEY") || env("ANTHROPIC_AUTH_TOKEN"));
      return hasKey || isProd ? "live" : "mock";
    },
    get roastModel() {
      return env("ROAST_MODEL") || "claude-haiku-5-5";
    },
    get roastEffort() {
      return effort("ROAST_EFFORT", "medium");
    },
    get reportModel() {
      return env("REPORT_MODEL") || "claude-opus-5-5";
    },
    get reportEffort() {
      return effort("REPORT_EFFORT", "high");
    },
  },

  limits: {
    get roastsPerIpPerDay() {
      return int("FREE_ROASTS_PER_IP_PER_DAY", 3);
    },
    /** Global circuit breaker so a viral spike can't run up the bill. */
    get roastsPerDay() {
      return int("FREE_ROASTS_PER_DAY", 2000);
    },
    /** Same URL within this window returns the cached roast (free for us, instant for them). */
    get cacheHours() {
      return int("ROAST_CACHE_HOURS", 24);
    },
  },

  report: {
    get priceCents() {
      return int("REPORT_PRICE_CENTS", 900);
    },
    /** Lets the $9 button unlock reports without Stripe. Off in production unless forced. */
    get allowFreeUnlock() {
      return env("ALLOW_FREE_REPORTS") === "1" || (!isProd && !env("STRIPE_SECRET_KEY"));
    },
  },

  pro: {
    get priceCents() {
      return int("PRO_PRICE_CENTS", 1900);
    },
    get walkthroughsPerMonth() {
      return int("PRO_WALKTHROUGHS_PER_MONTH", 10);
    },
    /** Fair-use ceiling on Pro roasts, so one account can't drain the budget. */
    get roastsPerDay() {
      return int("PRO_ROASTS_PER_DAY", 100);
    },
    /** Lets the upgrade button grant Pro without Stripe. Off in production unless forced. */
    get allowFreeUpgrade() {
      return env("ALLOW_FREE_PRO") === "1" || (!isProd && !env("STRIPE_SECRET_KEY"));
    },
  },

  email: {
    get resendKey() {
      return env("RESEND_API_KEY");
    },
    get from() {
      return env("EMAIL_FROM") || "Hatable <roast@hatable.app>";
    },
  },

  agent: {
    get model() {
      return env("AGENT_MODEL") || "claude-sonnet-5-5";
    },
    get effort() {
      return effort("AGENT_EFFORT", "medium");
    },
    get maxSteps() {
      return int("AGENT_MAX_STEPS", 25);
    },
  },

  get cronSecret() {
    return env("CRON_SECRET");
  },

  stripe: {
    get secretKey() {
      return env("STRIPE_SECRET_KEY");
    },
    get webhookSecret() {
      return env("STRIPE_WEBHOOK_SECRET");
    },
  },

  capture: {
    /** Browser Run over REST, for local dev against real Cloudflare rendering. */
    get accountId() {
      return env("CLOUDFLARE_ACCOUNT_ID");
    },
    get browserToken() {
      return env("CLOUDFLARE_BROWSER_TOKEN");
    },
    /** Path to a local Chrome for development. Auto-detected on macOS/Linux if unset. */
    get chromePath() {
      return env("CHROME_PATH");
    },
  },

  get ipHashSalt() {
    return env("IP_HASH_SALT") || "hatable-dev-salt";
  },
};
