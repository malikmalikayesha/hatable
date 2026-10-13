import "server-only";
import { config } from "./config";

/**
 * Sends through Resend's HTTP API. Without RESEND_API_KEY in development the
 * email is printed to the server log instead, so login works offline.
 */
export async function sendEmail(to: string, subject: string, html: string, text: string): Promise<void> {
  if (!config.email.resendKey) {
    if (config.isProd) throw new Error("RESEND_API_KEY is not set");
    console.info(`\n[email] to=${to} subject="${subject}"\n${text}\n`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${config.email.resendKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: config.email.from, to, subject, html, text }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

export function loginEmail(link: string): { subject: string; html: string; text: string } {
  const subject = "Your Hatable login link";
  const text = `Here's your login link. It works once and expires in 15 minutes:\n\n${link}\n\nIf you didn't ask for this, ignore it. Your app is safe from us. For now.`;
  const html = `<!doctype html><html><body style="margin:0;background:#0d0d0c;font-family:Arial,Helvetica,sans-serif;color:#f2ede3">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px"><tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;border:2px solid #f2ede3;background:#171715;padding:32px">
<tr><td style="font-size:28px;font-weight:bold;letter-spacing:1px;color:#ff3d1f">HATABLE</td></tr>
<tr><td style="padding-top:20px;font-size:16px;line-height:1.5">Here's your login link. It works once and expires in 15 minutes.</td></tr>
<tr><td style="padding-top:28px"><a href="${link}" style="display:inline-block;background:#ff3d1f;color:#0d0d0c;text-decoration:none;font-weight:bold;font-size:18px;padding:14px 26px">LOG IN</a></td></tr>
<tr><td style="padding-top:28px;font-size:13px;color:#a39e94">If you didn't ask for this, ignore it. Your app is safe from us. For now.</td></tr>
</table></td></tr></table></body></html>`;
  return { subject, html, text };
}
