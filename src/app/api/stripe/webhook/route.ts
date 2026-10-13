import { markReportPaid } from "@/lib/store";
import { verifyWebhook } from "@/lib/stripe";

export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });

  let event;
  try {
    event = await verifyWebhook(await req.text(), signature);
  } catch (err) {
    console.error("[stripe] webhook verification failed:", (err as Error).message);
    return new Response("Bad signature", { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object;
    const token = session.metadata?.report_token;
    if (token && session.payment_status === "paid") await markReportPaid(token);
  }
  // Generation starts when the buyer lands on (or returns to) their report page.
  return new Response("ok");
}
