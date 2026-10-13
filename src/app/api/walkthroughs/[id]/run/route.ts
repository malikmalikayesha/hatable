import { runWalkthrough } from "@/lib/agent/run";
import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { UserFacingError } from "@/lib/url";
import { getWalkthrough } from "@/lib/walkthroughs";

/**
 * Runs the agent while holding the request open (heartbeat every 10s). Workers
 * keep work alive only while a request is in flight, and the viewer page is
 * that request. The viewer polls GET for live steps in parallel.
 */
export async function POST(_req: Request, ctx: RouteContext<"/api/walkthroughs/[id]/run">) {
  const { id } = await ctx.params;
  let user, w;
  try {
    user = await requireUser();
    w = await getWalkthrough(id, user.id);
    if (!w) throw new UserFacingError("Walkthrough not found.", 404);
  } catch (err) {
    return errorResponse(err, "walkthroughs/run");
  }
  if (w.status !== "queued") return Response.json({ status: w.status });

  const encoder = new TextEncoder();
  const walkthrough = w;
  const email = user.email;
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const beat = setInterval(() => controller.enqueue(encoder.encode("\n")), 10_000);
      try {
        await runWalkthrough(walkthrough, email);
        controller.enqueue(encoder.encode(JSON.stringify({ done: true }) + "\n"));
      } finally {
        clearInterval(beat);
        controller.close();
      }
    },
  });
  return new Response(body, { headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" } });
}
