import { runReport } from "@/lib/roasting";
import { getReport, markReportPaid } from "@/lib/store";
import { stripe } from "@/lib/stripe";

type Ctx = RouteContext<"/api/report/[token]">;

export async function GET(_req: Request, ctx: Ctx) {
  const { token } = await ctx.params;
  const report = await getReport(token);
  if (!report) return Response.json({ error: "Report not found." }, { status: 404 });
  return Response.json({ status: report.status, error: report.error });
}

/**
 * Starts generation and holds the connection open until it finishes, sending a
 * heartbeat line every 10s. Workers only keep background work alive briefly after a
 * response ends, so the open request is what keeps a 1-2 minute Opus run alive.
 * If the tab closes mid-run, the claim goes stale and the next visit retries.
 */
export async function POST(req: Request, ctx: Ctx) {
  const { token } = await ctx.params;
  const { sessionId } = (await req.json().catch(() => ({}))) as { sessionId?: string };
  let report = await getReport(token);
  if (!report) return Response.json({ error: "Report not found." }, { status: 404 });

  if (report.status === "pending_payment" && sessionId) {
    const s = stripe();
    const session = s ? await s.checkout.sessions.retrieve(sessionId).catch(() => null) : null;
    if (session?.payment_status === "paid" && session.metadata?.report_token === token) {
      await markReportPaid(token);
      report = await getReport(token);
    }
  }
  if (!report || report.status === "pending_payment") {
    return Response.json({ status: "pending_payment" }, { status: 402 });
  }
  if (report.status === "ready") return Response.json({ status: "ready" });

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const beat = setInterval(() => controller.enqueue(encoder.encode("\n")), 10_000);
      try {
        const started = await runReport(token);
        const latest = await getReport(token);
        controller.enqueue(encoder.encode(JSON.stringify({ started, status: latest?.status, error: latest?.error }) + "\n"));
      } finally {
        clearInterval(beat);
        controller.close();
      }
    },
  });
  return new Response(body, { headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" } });
}
