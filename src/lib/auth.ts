import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { config } from "./config";
import { bindings, nowIso } from "./db";
import { loginEmail, sendEmail } from "./email";
import { randomId, sha256Hex } from "./ids";
import { getUser, upsertUserByEmail, type User } from "./users";
import { UserFacingError } from "./url";

export const SESSION_COOKIE = "hatable_session";
const SESSION_DAYS = 30;
const LINK_MINUTES = 15;

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[a-z]{2,}$/i;

/**
 * Emails a one-time login link. Returns the link itself only in development
 * without an email provider, so the flow can be tested locally.
 */
export async function requestLoginLink(rawEmail: string, next: string): Promise<{ devLink?: string }> {
  const email = rawEmail.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) throw new UserFacingError("That email looks wrong. Typo?");

  const { db } = await bindings();
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const recent = await db
    .prepare("SELECT COUNT(*) AS n FROM login_tokens WHERE email = ? AND created_at > ?")
    .bind(email, hourAgo)
    .first<{ n: number }>();
  if ((recent?.n ?? 0) >= 5) throw new UserFacingError("Too many login links. Check your inbox, or try again in an hour.", 429);

  const token = randomId(40);
  await db
    .prepare("INSERT INTO login_tokens (token_hash, email, created_at, expires_at) VALUES (?, ?, ?, ?)")
    .bind(await sha256Hex(token), email, nowIso(), new Date(Date.now() + LINK_MINUTES * 60_000).toISOString())
    .run();

  // The link opens a confirm page rather than logging in on GET, so email scanners
  // that pre-fetch links can't burn the token.
  const link = `${config.appUrl}/login/verify?token=${token}&next=${encodeURIComponent(safeNext(next))}`;
  const { subject, html, text } = loginEmail(link);
  await sendEmail(email, subject, html, text);
  return !config.isProd && !config.email.resendKey ? { devLink: link } : {};
}

/** Consumes a login token and starts a session. Returns the user. */
export async function completeLogin(token: string): Promise<User> {
  const { db } = await bindings();
  const hash = await sha256Hex(token);
  const claimed = await db
    .prepare("UPDATE login_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at > ? RETURNING email")
    .bind(nowIso(), hash, nowIso())
    .first<{ email: string }>();
  if (!claimed) throw new UserFacingError("That login link is expired or already used. Get a fresh one.", 400);

  const user = await upsertUserByEmail(claimed.email);
  const sessionToken = randomId(40);
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db
    .prepare("INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
    .bind(await sha256Hex(sessionToken), user.id, nowIso(), expires.toISOString())
    .run();

  (await cookies()).set(SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    secure: config.isProd,
    sameSite: "lax",
    path: "/",
    expires,
  });
  return user;
}

export async function logout(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    const { db } = await bindings();
    await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256Hex(token)).run();
  }
  jar.delete(SESSION_COOKIE);
}

/** The logged-in user for this request, or null. Cached per request. */
export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const { db } = await bindings();
  const session = await db
    .prepare("SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?")
    .bind(await sha256Hex(token), nowIso())
    .first<{ user_id: string }>();
  return session ? getUser(session.user_id) : null;
});

export async function requireUser(): Promise<User> {
  const user = await currentUser();
  if (!user) throw new UserFacingError("Log in first.", 401);
  return user;
}

export async function requirePro(): Promise<User> {
  const user = await requireUser();
  if (user.plan !== "pro") throw new UserFacingError("That's a Pro feature. Upgrade to unlock it.", 402);
  return user;
}

/** Only same-site relative paths, so a login link can't redirect somewhere hostile. */
export function safeNext(next: string | null | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/dashboard";
}
