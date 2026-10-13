import "server-only";
import { generateReport, generateRoast } from "./ai/claude";
import { capturePage } from "./capture";
import { config } from "./config";
import { detectFingerprints } from "./fingerprints";
import { clientIp, randomId, sha256Hex } from "./ids";
import {
  claimReportGeneration,
  countRoastsSince,
  failReport,
  findCachedRoast,
  finishReport,
  getReport,
  getRoast,
  insertRoast,
  putScreenshot,
  type Roast,
} from "./store";
import { markSiteRoasted } from "./sites";
import { UserFacingError, cacheKeyFor, normalizeUrl } from "./url";
import { isPro, type User } from "./users";

const DAY = 24 * 60 * 60 * 1000;

export const shotKey = (roastId: string) => `roasts/${roastId}/desktop.jpg`;

export type RoastOptions = {
  /** Logged-in user, if any. Pro users get a per-account fair-use cap instead of the per-IP one. */
  user?: User | null;
  /** Tracked site this roast belongs to (score history). */
  siteId?: string | null;
  /** Skip the URL cache (Pro re-roasts). */
  fresh?: boolean;
  /** Scheduled re-roasts skip per-visitor limits but still respect the global breaker. */
  scheduled?: boolean;
};

/** The roast: cache check -> rate limits -> capture -> Haiku -> save. */
export async function createRoast(
  rawUrl: string,
  headers: Headers,
  opts: RoastOptions = {},
): Promise<{ id: string; cached: boolean }> {
  const url = normalizeUrl(rawUrl);
  const urlKey = cacheKeyFor(url);
  const pro = isPro(opts.user ?? null);

  if (!opts.fresh || !pro) {
    const cached = await findCachedRoast(urlKey, new Date(Date.now() - config.limits.cacheHours * 60 * 60 * 1000));
    if (cached && !opts.siteId) return { id: cached.id, cached: true };
  }

  const ipHash = await sha256Hex(`${config.ipHashSalt}:${clientIp(headers)}`);
  const since = new Date(Date.now() - DAY);
  const everyone = await countRoastsSince(since);
  if (everyone >= config.limits.roastsPerDay) {
    throw new UserFacingError("We've roasted so many apps today that the oven needs a break. Try again later.", 503);
  }
  if (!opts.scheduled) {
    if (pro) {
      if ((await countRoastsSince(since, { userId: opts.user!.id })) >= config.pro.roastsPerDay) {
        throw new UserFacingError(`You've hit today's fair-use cap of ${config.pro.roastsPerDay} roasts. Impressive. Tomorrow.`, 429);
      }
    } else if ((await countRoastsSince(since, { ipHash })) >= config.limits.roastsPerIpPerDay) {
      throw new UserFacingError(
        `That's your ${config.limits.roastsPerIpPerDay} free roasts for today. Go Pro for unlimited, or come back tomorrow.`,
        429,
      );
    }
  }

  const snapshot = await capturePage(url);
  if (!snapshot.desktopShot && snapshot.text.length < 40 && snapshot.headings.length === 0) {
    throw new UserFacingError("We loaded your page and found... nothing. Even we can't hate what we can't see.", 422);
  }
  const fingerprints = detectFingerprints(snapshot);
  const result = await generateRoast(snapshot, fingerprints);

  const id = randomId(10);
  if (snapshot.desktopShot) await putScreenshot(shotKey(id), snapshot.desktopShot);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- dropping the heavy fields
  const { html: _html, desktopShot: _d, mobileShot: _m, ...stored } = snapshot;
  const roast: Roast = {
    id,
    url: snapshot.finalUrl,
    urlKey,
    createdAt: new Date().toISOString(),
    title: snapshot.title,
    engine: snapshot.engine,
    hasShot: Boolean(snapshot.desktopShot),
    fingerprints,
    result,
    snapshot: stored,
    userId: opts.user?.id ?? null,
    siteId: opts.siteId ?? null,
  };
  await insertRoast(roast, ipHash);
  if (opts.siteId) await markSiteRoasted(opts.siteId, roast.createdAt);
  return { id, cached: false };
}

/**
 * The paid report. Re-captures the page (fresh, plus mobile) and runs Opus.
 * Returns false if another request already holds the generation claim.
 */
export async function runReport(token: string): Promise<boolean> {
  if (!(await claimReportGeneration(token))) return false;
  try {
    const report = await getReport(token);
    const roast = report && (await getRoast(report.roastId));
    if (!roast) throw new Error("roast not found");

    const snapshot = await capturePage(new URL(roast.url), { mobile: true }).catch((err) => {
      // The site may be down now; fall back to what we saw at roast time.
      console.warn("[report] re-capture failed, using stored snapshot:", (err as Error).message);
      return { ...roast.snapshot, html: "", desktopShot: null, mobileShot: null };
    });
    const result = await generateReport(snapshot, roast.fingerprints, roast.result);
    await finishReport(token, result);
  } catch (err) {
    console.error("[report] generation failed:", err);
    await failReport(token, err instanceof UserFacingError ? err.message : "Generation failed. Retrying usually works.");
  }
  return true;
}
