import "server-only";

/** 4, 6, or 0, like node:net's isIP, without depending on node:net in Workers. */
export function isIP(host: string): 0 | 4 | 6 {
  if (/^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/.test(host)) return 4;
  if (host.includes(":") && /^[0-9a-f:.]+$/i.test(host)) return 6;
  return 0;
}

export class UserFacingError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

/** Turns whatever people paste ("myapp.com", "HTTPS://MyApp.com/?utm=x#top") into a canonical URL. */
export function normalizeUrl(input: string): URL {
  let raw = input.trim();
  if (!raw) throw new UserFacingError("Paste a URL first. We can’t roast the void.");
  if (raw.length > 2048) throw new UserFacingError("That URL is longer than your onboarding flow.");
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new UserFacingError("That doesn’t look like a URL. Try something like myapp.com.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new UserFacingError("Only http and https links, please.");
  }
  if (url.username || url.password) {
    throw new UserFacingError("Please don’t paste credentials into URLs. Anywhere. Ever.");
  }
  if (!url.hostname.includes(".") || isBlockedHostname(url.hostname)) {
    throw new UserFacingError("We only roast public websites.");
  }

  url.hash = "";
  url.hostname = url.hostname.toLowerCase();
  // Tracking params don't change the page; dropping them makes the cache hit more often.
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_|ref$|fbclid$|gclid$|mc_)/i.test(key)) url.searchParams.delete(key);
  }
  if (url.pathname !== "/" && url.pathname.endsWith("/")) url.pathname = url.pathname.slice(0, -1);
  return url;
}

export function cacheKeyFor(url: URL): string {
  return `${url.hostname.replace(/^www\./, "")}${url.pathname === "/" ? "" : url.pathname}${url.search}`;
}

function isBlockedHostname(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return true;
  if (isIP(h)) return isPrivateIp(h);
  return false;
}

export function isPrivateIp(ip: string): boolean {
  const addr = ip.replace(/^\[|\]$/g, "").toLowerCase();
  if (isIP(addr) === 4) {
    const [a, b] = addr.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  if (isIP(addr) === 6) {
    if (addr === "::" || addr === "::1") return true;
    if (addr.startsWith("fc") || addr.startsWith("fd") || addr.startsWith("fe80")) return true;
    const mapped = addr.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateIp(mapped[1]);
    return false;
  }
  return true;
}

/**
 * Refuses anything that points into a private network (SSRF guard). On Workers the
 * runtime already confines fetch() to the public internet (global_fetch_strictly_public),
 * so the DNS check only runs under Node (`next dev`).
 */
export async function assertPublicHost(url: URL): Promise<void> {
  if (isBlockedHostname(url.hostname)) throw new UserFacingError("We only roast public websites.");
  if (isIP(url.hostname.replace(/^\[|\]$/g, ""))) return;
  if (typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers") return;
  const { lookup } = await import("node:dns/promises");
  let addresses: { address: string }[];
  try {
    addresses = await lookup(url.hostname, { all: true });
  } catch {
    throw new UserFacingError(`We couldn’t find ${url.hostname}. Is it live?`, 422);
  }
  if (addresses.length === 0 || addresses.some((a) => isPrivateIp(a.address))) {
    throw new UserFacingError("We only roast public websites.");
  }
}
