import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Browser, Page } from "playwright-core";
import { config } from "../config";
import { localChromePath, playwrightModule } from "../capture";
import { isIP, isPrivateIp } from "../url";

/** Cloudflare Browser Run in production, local Chrome under `next dev`. Same Playwright API. */
export async function openBrowser(): Promise<Browser> {
  if (config.onWorkers) {
    const { env } = getCloudflareContext();
    // Installed by worker.ts, which Wrangler bundles (it can resolve `cloudflare:workers`).
    const launch = (globalThis as { __hatableLaunchBrowser?: (binding: unknown) => Promise<unknown> }).__hatableLaunchBrowser;
    if (!launch) throw new Error("Browser Run launcher missing; is worker.ts the Worker entry?");
    return (await launch(env.BROWSER)) as Browser;
  }
  const executablePath = await localChromePath();
  if (!executablePath) throw new Error("No local Chrome found; set CHROME_PATH");
  const { chromium } = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ playwrightModule())) as typeof import("playwright-core");
  return chromium.launch({ executablePath, headless: true });
}

export const VIEWPORT = { width: 1280, height: 800 };

/** A fresh page that can't reach private networks and closes any popup it opens. */
export async function openPage(browser: Browser): Promise<{ page: Page; popups: string[] }> {
  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const popups: string[] = [];
  context.on("page", (p) => {
    if (p === page) return;
    popups.push(p.url());
    void p.close().catch(() => {});
  });
  await page.route("**/*", (route) => {
    try {
      const host = new URL(route.request().url()).hostname.replace(/^\[|\]$/g, "");
      if (host === "localhost" || (isIP(host) && isPrivateIp(host))) return route.abort();
    } catch {
      return route.abort();
    }
    return route.continue();
  });
  return { page, popups };
}
