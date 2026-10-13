import { config } from "@/lib/config";
import { randomId } from "@/lib/ids";
import { createReport, getRoast, setReportSession } from "@/lib/store";
import { stripe } from "@/lib/stripe";

export async function POST(req: Request) {
  const { roastId } = (await req.json().catch(() => ({}))) as { roastId?: string };
  const roast = typeof roastId === "string" ? await getRoast(roastId) : null;
  if (!roast) return Response.json({ error: "We couldn’t find that roast." }, { status: 404 });

  const token = randomId(24);
  const s = stripe();

  if (!s) {
    if (!config.report.allowFreeUnlock) {
      return Response.json({ error: "Payments aren’t set up yet. Check back soon." }, { status: 503 });
    }
    await createReport(token, roast.id, "paid");
    return Response.json({ url: `/report/${token}` });
  }

  await createReport(token, roast.id, "pending_payment");
  const host = new URL(roast.url).hostname.replace(/^www\./, "");
  const session = await s.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: config.report.priceCents,
          product_data: {
            name: `Hatable Full Report: ${host}`,
            description: "Prioritized fixes, rewritten copy, mobile check, vibe detox, and a copy-paste fix prompt.",
          },
        },
      },
    ],
    metadata: { report_token: token, roast_id: roast.id },
    success_url: `${config.appUrl}/report/${token}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${config.appUrl}/r/${roast.id}`,
  });
  await setReportSession(token, session.id);
  return Response.json({ url: session.url });
}
