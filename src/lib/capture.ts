import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { parse, type HTMLElement } from "node-html-parser";
import { config } from "./config";
import { UserFacingError, assertPublicHost, isIP, isPrivateIp } from "./url";

export type PageSnapshot = {
  requestedUrl: string;
  finalUrl: string;
  engine: "browser-run" | "chrome" | "fetch";
  title: string;
  description: string;
  lang: string;
  generator: string;
  hasViewportMeta: boolean;
  hasOgImage: boolean;
  headings: string[];
  ctas: string[];
  /** Visible text, rendered if a browser was used. Truncated. */
  text: string;
  /** Raw or rendered HTML, truncated. Used for fingerprinting, not sent to the model. */
  html: string;
  desktopShot: Buffer | null;
  mobileShot: Buffer | null;
};

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36 HatableRoaster/1.0";
// Without a real-looking UA, sites with bot protection 403 the headless mobile context.
const MOBILE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1 HatableRoaster/1.0";
const MAX_HTML_BYTES = 3_000_000;
const MAX_TEXT_CHARS = 14_000;
const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };

/**
 * Capture engines, best first:
 *   1. Cloudflare Browser Run (Worker binding in production, REST API in dev if configured)
 *   2. Local Chrome via playwright-core (development only)
 *   3. Plain fetch, no screenshot
 * A real browser matters: most vibe-coded apps render client-side, so a plain fetch
 * sees an empty <div id="root">.
 */
export async function capturePage(url: URL, opts: { mobile?: boolean } = {}): Promise<PageSnapshot> {
  await assertPublicHost(url);

  const browserRun = browserRunClient();
  if (browserRun) {
    try {
      return await captureWithBrowserRun(browserRun, url, opts);
    } catch (err) {
      if (err instanceof UserFacingError) throw err;
      console.warn("[capture] Browser Run failed, falling back:", (err as Error).message);
    }
  }

  if (!config.onWorkers && (await localChromePath())) {
    try {
      return await captureWithChrome(url, opts);
    } catch (err) {
      if (err instanceof UserFacingError) throw err;
      console.warn("[capture] local chrome failed, falling back:", (err as Error).message);
    }
  }

  const page = await fetchHtml(url);
  return snapshotFromHtml(url.toString(), page.finalUrl, page.html, null, "fetch");
}

function logNull(err: unknown): null {
  console.warn("[capture] screenshot failed:", (err as Error).message);
  return null;
}

/* ----------------------------------------------------------------------------
 * Engine 1: Cloudflare Browser Run quick actions.
 * ------------------------------------------------------------------------- */

type BrowserRunCall = (action: "snapshot" | "screenshot", body: Record<string, unknown>) => Promise<Response>;

function browserRunClient(): BrowserRunCall | null {
  if (config.onWorkers) {
    const { env } = getCloudflareContext();
    if (env.BROWSER) {
      return (action, body) => env.BROWSER.quickAction(action as "snapshot", body as unknown as BrowserRunSnapshotOptions);
    }
  }
  const { accountId, browserToken } = config.capture;
  if (accountId && browserToken) {
    return (action, body) =>
      fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/browser-run/${action}`, {
        method: "POST",
        headers: { authorization: `Bearer ${browserToken}`, "content-type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(60_000),
      });
  }
  return null;
}

const browserRunBase = {
  userAgent: UA,
  gotoOptions: { waitUntil: ["domcontentloaded", "networkidle2"], timeout: 25_000 },
  waitForTimeout: 900,
  bestAttempt: true,
  cacheTTL: 3600,
  rejectResourceTypes: ["media"],
};

async function captureWithBrowserRun(call: BrowserRunCall, url: URL, opts: { mobile?: boolean }): Promise<PageSnapshot> {
  const [snapRes, mobileShot] = await Promise.all([
    call("snapshot", {
      ...browserRunBase,
      url: url.toString(),
      formats: ["content", "screenshot", "markdown"],
      viewport: { ...DESKTOP, deviceScaleFactor: 1 },
      screenshotOptions: { type: "jpeg", quality: 78, fullPage: false },
    }),
    opts.mobile
      ? call("screenshot", {
          ...browserRunBase,
          userAgent: MOBILE_UA,
          url: url.toString(),
          viewport: { ...MOBILE, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
          screenshotOptions: { type: "jpeg", quality: 78, fullPage: false },
        })
          .then(async (r) => (r.ok ? Buffer.from(await r.arrayBuffer()) : logNull(new Error(`mobile ${r.status}`))))
          .catch(logNull)
      : Promise.resolve(null),
  ]);

  const used = snapRes.headers.get("x-browser-ms-used");
  if (used) console.info(`[capture] Browser Run used ${used}ms for ${url.hostname}`);
  if (!snapRes.ok) throw new Error(`Browser Run ${snapRes.status}: ${(await snapRes.text()).slice(0, 300)}`);

  const json = (await snapRes.json()) as {
    success: boolean;
    result?: { content?: string; screenshot?: string; markdown?: string };
    meta?: { status?: number; title?: string };
    errors?: { message: string }[];
  };
  if (!json.success || !json.result) {
    throw new Error(`Browser Run failed: ${json.errors?.map((e) => e.message).join("; ") ?? "unknown"}`);
  }
  const status = json.meta?.status ?? 200;
  if (status >= 400) {
    throw new UserFacingError(
      `Your site answered with HTTP ${status}. We can’t roast an error page (well, we could).`,
      422,
    );
  }

  const html = (json.result.content ?? "").slice(0, MAX_HTML_BYTES);
  const text = markdownToText(json.result.markdown ?? "");
  const snapshot = snapshotFromHtml(url.toString(), url.toString(), html, text || null, "browser-run");
  snapshot.desktopShot = json.result.screenshot ? Buffer.from(json.result.screenshot, "base64") : null;
  snapshot.mobileShot = mobileShot;
  return snapshot;
}

function markdownToText(md: string): string {
  return md
    .replace(/^---[\s\S]*?---\s*/, "") // frontmatter
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "") // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // links -> text
    .replace(/[#>*_`]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/* ----------------------------------------------------------------------------
 * Engine 2: local Chrome via playwright-core. Development only; the module is
 * loaded through an opaque specifier so it never ends up in the Worker bundle.
 * ------------------------------------------------------------------------- */

// Read through process.env so no bundler can constant-fold it into a static import.
export const playwrightModule = () => process.env.HATABLE_PLAYWRIGHT_MODULE || "playwright-core";

export async function localChromePath(): Promise<string> {
  if (config.capture.chromePath) return config.capture.chromePath;
  if (config.isProd) return "";
  const { existsSync } = await import("node:fs");
  const candidates = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ];
  return candidates.find((p) => existsSync(p)) ?? "";
}

async function captureWithChrome(url: URL, opts: { mobile?: boolean }): Promise<PageSnapshot> {
  const { chromium } = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ playwrightModule())) as typeof import("playwright-core");
  const browser = await chromium.launch({ executablePath: await localChromePath(), headless: true });

  try {
    const desktop = await renderInContext(browser, url, {
      viewport: DESKTOP,
      deviceScaleFactor: 1,
      userAgent: UA,
    });

    let mobileShot: Buffer | null = null;
    if (opts.mobile) {
      mobileShot = await renderInContext(browser, new URL(desktop.finalUrl), {
        viewport: MOBILE,
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        userAgent: MOBILE_UA,
      })
        .then((r) => r.shot)
        .catch(logNull);
    }

    const snapshot = snapshotFromHtml(url.toString(), desktop.finalUrl, desktop.html, desktop.text, "chrome");
    snapshot.desktopShot = desktop.shot;
    snapshot.mobileShot = mobileShot;
    return snapshot;
  } finally {
    await browser.close().catch(() => {});
  }
}

type Browser = Awaited<ReturnType<typeof import("playwright-core")["chromium"]["launch"]>>;
type ContextOptions = Parameters<Browser["newContext"]>[0];

async function renderInContext(browser: Browser, url: URL, contextOptions: ContextOptions) {
  const context = await browser.newContext({ ...contextOptions, javaScriptEnabled: true });
  try {
    const page = await context.newPage();
    // Pages can redirect or fetch into private networks; refuse anything that names one directly.
    await page.route("**/*", (route) => {
      try {
        const host = new URL(route.request().url()).hostname.replace(/^\[|\]$/g, "");
        if (host === "localhost" || (isIP(host) && isPrivateIp(host))) return route.abort();
      } catch {
        return route.abort();
      }
      return route.continue();
    });

    const response = await page.goto(url.toString(), { waitUntil: "domcontentloaded", timeout: 25_000 });
    if (response && response.status() >= 400) {
      throw new UserFacingError(
        `Your site answered with HTTP ${response.status()}. We can’t roast an error page (well, we could).`,
        422,
      );
    }
    await page.waitForLoadState("networkidle", { timeout: 6_000 }).catch(() => {});
    await page.waitForTimeout(900); // let hero animations settle
    await dismissCookieBanners(page);

    const shot = await page.screenshot({ type: "jpeg", quality: 78, fullPage: false });
    const html = (await page.content()).slice(0, MAX_HTML_BYTES);
    const text = await page.evaluate(() => document.body?.innerText ?? "").catch(() => "");
    return { shot, html, text, finalUrl: page.url() };
  } finally {
    await context.close().catch(() => {});
  }
}

async function dismissCookieBanners(page: import("playwright-core").Page) {
  for (const label of ["Accept all", "Accept", "I agree", "Got it", "Allow all"]) {
    const button = page.getByRole("button", { name: label, exact: true }).first();
    if (await button.isVisible({ timeout: 150 }).catch(() => false)) {
      await button.click({ timeout: 1_000 }).catch(() => {});
      await page.waitForTimeout(300);
      return;
    }
  }
}

/* ----------------------------------------------------------------------------
 * Engine 3: plain fetch. No screenshot, and no text for client-rendered apps.
 * ------------------------------------------------------------------------- */

async function fetchHtml(start: URL): Promise<{ html: string; finalUrl: string }> {
  let current = start;
  for (let hop = 0; hop < 5; hop++) {
    await assertPublicHost(current);
    let res: Response;
    try {
      res = await fetch(current, {
        redirect: "manual",
        headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml" },
        signal: AbortSignal.timeout(12_000),
      });
    } catch {
      throw new UserFacingError(`We couldn’t reach ${current.hostname}. Is it down, or just shy?`, 422);
    }

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) break;
      current = new URL(location, current);
      if (current.protocol !== "http:" && current.protocol !== "https:") break;
      continue;
    }
    if (res.status >= 400) {
      throw new UserFacingError(
        `Your site answered with HTTP ${res.status}. We can’t roast an error page (well, we could).`,
        422,
      );
    }
    const type = res.headers.get("content-type") ?? "";
    if (!type.includes("html")) {
      throw new UserFacingError("That link isn’t a web page. Send us the page people actually land on.", 422);
    }
    const html = await readCapped(res, MAX_HTML_BYTES);
    return { html, finalUrl: current.toString() };
  }
  throw new UserFacingError("Too many redirects. Even your URL can’t commit.", 422);
}

async function readCapped(res: Response, maxBytes: number): Promise<string> {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (total < maxBytes) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.byteLength;
  }
  await reader.cancel().catch(() => {});
  return new TextDecoder().decode(Buffer.concat(chunks)).slice(0, maxBytes);
}

/* ----------------------------------------------------------------------------
 * HTML -> structured signals.
 * ------------------------------------------------------------------------- */

function snapshotFromHtml(
  requestedUrl: string,
  finalUrl: string,
  html: string,
  renderedText: string | null,
  engine: PageSnapshot["engine"],
): PageSnapshot {
  const root = parse(html, { comment: false, blockTextElements: { script: true, style: true } });
  const meta = (selector: string) => root.querySelector(selector)?.getAttribute("content")?.trim() ?? "";
  const clean = (s: string) => s.replace(/\s+/g, " ").trim();

  const headings = root
    .querySelectorAll("h1, h2, h3")
    .map((h) => clean(h.text))
    .filter(Boolean)
    .slice(0, 30);

  const ctas = unique(
    root
      .querySelectorAll("button, a[class*='btn'], a[class*='button'], a[role='button'], [class*='cta']")
      .map((el) => clean(el.text))
      .filter((t) => t.length > 1 && t.length < 40),
  ).slice(0, 25);

  let text = renderedText ? clean(renderedText) : visibleText(root);
  text = text.slice(0, MAX_TEXT_CHARS);

  return {
    requestedUrl,
    finalUrl,
    engine,
    title: clean(root.querySelector("title")?.text ?? ""),
    description: meta('meta[name="description"]') || meta('meta[property="og:description"]'),
    lang: root.querySelector("html")?.getAttribute("lang") ?? "",
    generator: meta('meta[name="generator"]'),
    hasViewportMeta: Boolean(root.querySelector('meta[name="viewport"]')),
    hasOgImage: Boolean(meta('meta[property="og:image"]')),
    headings,
    ctas,
    text,
    html,
    desktopShot: null,
    mobileShot: null,
  };
}

function visibleText(root: HTMLElement): string {
  const body = root.querySelector("body") ?? root;
  for (const el of body.querySelectorAll("script, style, noscript, svg, template")) el.remove();
  return body.structuredText.replace(/\s+/g, " ").trim();
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}
