import "server-only";
import type { PageSnapshot } from "./capture";
import type { Fingerprints } from "./fingerprints";
import type { ReportResult, RoastResult } from "./ai/schemas";
import { bindings } from "./db";

/*
 * D1 for rows, R2 for screenshots. Under `next dev` these are local emulations
 * (via initOpenNextCloudflareForDev), so dev and production share one code path.
 */

/** Everything the paid report needs to re-run analysis without re-fetching text. */
export type StoredSnapshot = Omit<PageSnapshot, "html" | "desktopShot" | "mobileShot">;

export type Roast = {
  id: string;
  url: string;
  urlKey: string;
  createdAt: string;
  title: string;
  engine: string;
  hasShot: boolean;
  fingerprints: Fingerprints;
  result: RoastResult;
  snapshot: StoredSnapshot;
  userId: string | null;
  siteId: string | null;
  contentHash: string | null;
};

export type ReportStatus = "pending_payment" | "paid" | "generating" | "ready" | "failed";

export type Report = {
  token: string;
  roastId: string;
  createdAt: string;
  status: ReportStatus;
  stripeSessionId: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  error: string | null;
  result: ReportResult | null;
};

/* --------------------------------- roasts --------------------------------- */

type RoastRow = {
  id: string;
  url: string;
  url_key: string;
  created_at: string;
  title: string;
  engine: string;
  has_shot: number;
  fingerprints: string;
  result: string;
  snapshot: string;
  user_id: string | null;
  site_id: string | null;
  content_hash: string | null;
};

const toRoast = (r: RoastRow): Roast => ({
  id: r.id,
  url: r.url,
  urlKey: r.url_key,
  createdAt: r.created_at,
  title: r.title,
  engine: r.engine,
  hasShot: r.has_shot === 1,
  fingerprints: JSON.parse(r.fingerprints),
  result: JSON.parse(r.result),
  snapshot: JSON.parse(r.snapshot),
  userId: r.user_id,
  siteId: r.site_id,
  contentHash: r.content_hash,
});

export async function getRoast(id: string): Promise<Roast | null> {
  const { db } = await bindings();
  const row = await db.prepare("SELECT * FROM roasts WHERE id = ?").bind(id).first<RoastRow>();
  return row ? toRoast(row) : null;
}

export async function findCachedRoast(urlKey: string, since: Date): Promise<Roast | null> {
  const { db } = await bindings();
  const row = await db
    .prepare("SELECT * FROM roasts WHERE url_key = ? AND created_at > ? ORDER BY created_at DESC LIMIT 1")
    .bind(urlKey, since.toISOString())
    .first<RoastRow>();
  return row ? toRoast(row) : null;
}

export async function insertRoast(roast: Roast, ipHash: string): Promise<void> {
  const { db } = await bindings();
  await db
    .prepare(
      `INSERT INTO roasts (id, url, url_key, ip_hash, created_at, title, engine, has_shot, fingerprints, result, snapshot, user_id, site_id, content_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      roast.id,
      roast.url,
      roast.urlKey,
      ipHash,
      roast.createdAt,
      roast.title,
      roast.engine,
      roast.hasShot ? 1 : 0,
      JSON.stringify(roast.fingerprints),
      JSON.stringify(roast.result),
      JSON.stringify(roast.snapshot),
      roast.userId,
      roast.siteId,
      roast.contentHash,
    )
    .run();
}

export async function countRoastsSince(since: Date, by: { ipHash?: string; userId?: string } = {}): Promise<number> {
  const { db } = await bindings();
  const iso = since.toISOString();
  const stmt = by.userId
    ? db.prepare("SELECT COUNT(*) AS n FROM roasts WHERE user_id = ? AND created_at > ?").bind(by.userId, iso)
    : by.ipHash
      ? db.prepare("SELECT COUNT(*) AS n FROM roasts WHERE ip_hash = ? AND created_at > ?").bind(by.ipHash, iso)
      : db.prepare("SELECT COUNT(*) AS n FROM roasts WHERE created_at > ?").bind(iso);
  return (await stmt.first<{ n: number }>())?.n ?? 0;
}

export async function latestRoastForSite(siteId: string): Promise<Roast | null> {
  const { db } = await bindings();
  const row = await db
    .prepare("SELECT * FROM roasts WHERE site_id = ? ORDER BY created_at DESC LIMIT 1")
    .bind(siteId)
    .first<RoastRow>();
  return row ? toRoast(row) : null;
}

/** Score history for a tracked site, oldest first. */
export async function roastsForSite(siteId: string, limit = 52): Promise<Roast[]> {
  const { db } = await bindings();
  const { results } = await db
    .prepare("SELECT * FROM (SELECT * FROM roasts WHERE site_id = ? ORDER BY created_at DESC LIMIT ?) ORDER BY created_at ASC")
    .bind(siteId, limit)
    .all<RoastRow>();
  return results.map(toRoast);
}

/* ------------------------------- screenshots ------------------------------- */

export async function putScreenshot(key: string, bytes: Uint8Array): Promise<void> {
  const { shots } = await bindings();
  await shots.put(key, bytes, { httpMetadata: { contentType: "image/jpeg", cacheControl: "public, max-age=31536000, immutable" } });
}

export async function getScreenshot(key: string): Promise<ArrayBuffer | null> {
  const { shots } = await bindings();
  const obj = await shots.get(key);
  return obj ? obj.arrayBuffer() : null;
}

/* --------------------------------- reports --------------------------------- */

type ReportRow = {
  token: string;
  roast_id: string;
  created_at: string;
  status: ReportStatus;
  stripe_session_id: string | null;
  started_at: string | null;
  finished_at: string | null;
  error: string | null;
  result: string | null;
};

const toReport = (r: ReportRow): Report => ({
  token: r.token,
  roastId: r.roast_id,
  createdAt: r.created_at,
  status: r.status,
  stripeSessionId: r.stripe_session_id,
  startedAt: r.started_at,
  finishedAt: r.finished_at,
  error: r.error,
  result: r.result ? JSON.parse(r.result) : null,
});

export async function createReport(token: string, roastId: string, status: ReportStatus): Promise<void> {
  const { db } = await bindings();
  await db
    .prepare("INSERT INTO reports (token, roast_id, created_at, status) VALUES (?, ?, ?, ?)")
    .bind(token, roastId, new Date().toISOString(), status)
    .run();
}

export async function getReport(token: string): Promise<Report | null> {
  const { db } = await bindings();
  const row = await db.prepare("SELECT * FROM reports WHERE token = ?").bind(token).first<ReportRow>();
  return row ? toReport(row) : null;
}

export async function setReportSession(token: string, sessionId: string): Promise<void> {
  const { db } = await bindings();
  await db.prepare("UPDATE reports SET stripe_session_id = ? WHERE token = ?").bind(sessionId, token).run();
}

/** pending_payment -> paid. Idempotent; safe to call from both the webhook and the success page. */
export async function markReportPaid(token: string): Promise<void> {
  const { db } = await bindings();
  await db.prepare("UPDATE reports SET status = 'paid' WHERE token = ? AND status = 'pending_payment'").bind(token).run();
}

/**
 * Atomically takes the right to generate. Succeeds for paid or failed reports, or a
 * generation that started more than `staleMinutes` ago (the tab that started it died).
 */
export async function claimReportGeneration(token: string, staleMinutes = 6): Promise<boolean> {
  const { db } = await bindings();
  const now = new Date();
  const stale = new Date(now.getTime() - staleMinutes * 60_000).toISOString();
  const res = await db
    .prepare(
      `UPDATE reports SET status = 'generating', started_at = ?, error = NULL
       WHERE token = ? AND (status IN ('paid', 'failed') OR (status = 'generating' AND started_at < ?))`,
    )
    .bind(now.toISOString(), token, stale)
    .run();
  return res.meta.changes === 1;
}

export async function finishReport(token: string, result: ReportResult): Promise<void> {
  const { db } = await bindings();
  await db
    .prepare("UPDATE reports SET status = 'ready', result = ?, finished_at = ? WHERE token = ?")
    .bind(JSON.stringify(result), new Date().toISOString(), token)
    .run();
}

export async function failReport(token: string, error: string): Promise<void> {
  const { db } = await bindings();
  await db
    .prepare("UPDATE reports SET status = 'failed', error = ?, finished_at = ? WHERE token = ?")
    .bind(error.slice(0, 500), new Date().toISOString(), token)
    .run();
}
