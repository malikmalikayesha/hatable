import "server-only";
import { parse } from "node-html-parser";
import { bindings, nowIso } from "./db";
import { randomId } from "./ids";
import { UserFacingError, assertPublicHost, cacheKeyFor, normalizeUrl } from "./url";
import type { User } from "./users";

export const MAX_SITES = 10;
const WEEK = 7 * 24 * 60 * 60 * 1000;

export type Site = {
  id: string;
  userId: string;
  url: string;
  urlKey: string;
  createdAt: string;
  verifyToken: string;
  verifiedAt: string | null;
  autoReroast: boolean;
  lastRoastAt: string | null;
};

type SiteRow = {
  id: string;
  user_id: string;
  url: string;
  url_key: string;
  created_at: string;
  verify_token: string;
  verified_at: string | null;
  auto_reroast: number;
  last_roast_at: string | null;
};

const toSite = (r: SiteRow): Site => ({
  id: r.id,
  userId: r.user_id,
  url: r.url,
  urlKey: r.url_key,
  createdAt: r.created_at,
  verifyToken: r.verify_token,
  verifiedAt: r.verified_at,
  autoReroast: r.auto_reroast === 1,
  lastRoastAt: r.last_roast_at,
});

export const verificationMeta = (site: Site) => `<meta name="hatable-verification" content="${site.verifyToken}">`;
export const verificationTxt = (site: Site) => `hatable-verification=${site.verifyToken}`;

export async function createSite(user: User, rawUrl: string): Promise<Site> {
  const url = normalizeUrl(rawUrl);
  const urlKey = cacheKeyFor(url);
  const { db } = await bindings();
  const existing = await db
    .prepare("SELECT * FROM sites WHERE user_id = ? AND url_key = ?")
    .bind(user.id, urlKey)
    .first<SiteRow>();
  if (existing) return toSite(existing);

  const count = await db.prepare("SELECT COUNT(*) AS n FROM sites WHERE user_id = ?").bind(user.id).first<{ n: number }>();
  if ((count?.n ?? 0) >= MAX_SITES) throw new UserFacingError(`You can track up to ${MAX_SITES} sites. Remove one first.`);

  const id = randomId(10);
  await db
    .prepare("INSERT INTO sites (id, user_id, url, url_key, created_at, verify_token) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(id, user.id, url.toString(), urlKey, nowIso(), randomId(24))
    .run();
  return (await getSite(id, user.id))!;
}

export async function getSite(id: string, userId: string): Promise<Site | null> {
  const { db } = await bindings();
  const row = await db.prepare("SELECT * FROM sites WHERE id = ? AND user_id = ?").bind(id, userId).first<SiteRow>();
  return row ? toSite(row) : null;
}

export async function listSites(userId: string): Promise<(Site & { latestScore: number | null; previousScore: number | null })[]> {
  const { db } = await bindings();
  const { results } = await db
    .prepare(
      `SELECT s.*,
         (SELECT json_extract(result, '$.hatability') FROM roasts r WHERE r.site_id = s.id ORDER BY created_at DESC LIMIT 1) AS latest,
         (SELECT json_extract(result, '$.hatability') FROM roasts r WHERE r.site_id = s.id ORDER BY created_at DESC LIMIT 1 OFFSET 1) AS previous
       FROM sites s WHERE s.user_id = ? ORDER BY s.created_at ASC`,
    )
    .bind(userId)
    .all<SiteRow & { latest: number | null; previous: number | null }>();
  return results.map((r) => ({ ...toSite(r), latestScore: r.latest, previousScore: r.previous }));
}

export async function deleteSite(id: string, userId: string): Promise<void> {
  const { db } = await bindings();
  await db.batch([
    db.prepare("UPDATE roasts SET site_id = NULL WHERE site_id = ? AND user_id = ?").bind(id, userId),
    db.prepare("UPDATE walkthroughs SET site_id = NULL WHERE site_id = ? AND user_id = ?").bind(id, userId),
    db.prepare("DELETE FROM sites WHERE id = ? AND user_id = ?").bind(id, userId),
  ]);
}

export async function setAutoReroast(id: string, userId: string, on: boolean): Promise<void> {
  const { db } = await bindings();
  await db.prepare("UPDATE sites SET auto_reroast = ? WHERE id = ? AND user_id = ?").bind(on ? 1 : 0, id, userId).run();
}

export async function markSiteRoasted(id: string, at: string): Promise<void> {
  const { db } = await bindings();
  await db.prepare("UPDATE sites SET last_roast_at = ? WHERE id = ?").bind(at, id).run();
}

/** Pro users' sites whose last roast is over a week old, oldest first. */
export async function sitesDueForReroast(limit: number): Promise<{ site: Site; userId: string }[]> {
  const { db } = await bindings();
  const cutoff = new Date(Date.now() - WEEK).toISOString();
  const { results } = await db
    .prepare(
      `SELECT s.* FROM sites s JOIN users u ON u.id = s.user_id
       WHERE s.auto_reroast = 1 AND u.plan = 'pro' AND (s.last_roast_at IS NULL OR s.last_roast_at < ?)
       ORDER BY s.last_roast_at ASC LIMIT ?`,
    )
    .bind(cutoff, limit)
    .all<SiteRow>();
  return results.map((r) => ({ site: toSite(r), userId: r.user_id }));
}

/**
 * Ownership check: a <meta name="hatable-verification"> tag on the homepage, or a
 * TXT record on the domain. Verified sites let the agent fill forms and sign up.
 */
export async function verifySite(site: Site): Promise<{ verified: boolean; method?: "meta" | "dns" }> {
  if (site.verifiedAt) return { verified: true };
  const url = new URL(site.url);
  const found = (await checkMetaTag(url, site.verifyToken)) ? "meta" : (await checkDnsTxt(url.hostname, site.verifyToken)) ? "dns" : null;
  if (!found) return { verified: false };
  const { db } = await bindings();
  await db.prepare("UPDATE sites SET verified_at = ? WHERE id = ?").bind(nowIso(), site.id).run();
  return { verified: true, method: found };
}

async function checkMetaTag(url: URL, token: string): Promise<boolean> {
  try {
    await assertPublicHost(url);
    const res = await fetch(new URL("/", url), {
      headers: { "user-agent": "HatableVerifier/1.0" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return false;
    const html = (await res.text()).slice(0, 500_000);
    const meta = parse(html).querySelector('meta[name="hatable-verification"]');
    return meta?.getAttribute("content")?.trim() === token;
  } catch {
    return false;
  }
}

async function checkDnsTxt(hostname: string, token: string): Promise<boolean> {
  const names = [hostname, hostname.replace(/^www\./, "")].filter((v, i, a) => a.indexOf(v) === i);
  for (const name of names) {
    try {
      const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=TXT`, {
        headers: { accept: "application/dns-json" },
        signal: AbortSignal.timeout(8_000),
      });
      const data = (await res.json()) as { Answer?: { data: string }[] };
      if (data.Answer?.some((a) => a.data.replace(/"/g, "").includes(`hatable-verification=${token}`))) return true;
    } catch {
      // try the next name
    }
  }
  return false;
}
