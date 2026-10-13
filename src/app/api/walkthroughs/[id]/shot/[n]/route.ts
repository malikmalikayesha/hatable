import { currentUser } from "@/lib/auth";
import { getScreenshot } from "@/lib/store";
import { getWalkthrough, shotKeyFor } from "@/lib/walkthroughs";

/** Step screenshots are private to the walkthrough's owner. */
export async function GET(_req: Request, ctx: RouteContext<"/api/walkthroughs/[id]/shot/[n]">) {
  const { id, n } = await ctx.params;
  const user = await currentUser();
  if (!user || !/^\d{1,3}$/.test(n) || !(await getWalkthrough(id, user.id))) return new Response("Not found", { status: 404 });
  const bytes = await getScreenshot(shotKeyFor(id, Number(n)));
  if (!bytes) return new Response("Not found", { status: 404 });
  return new Response(bytes, { headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=86400" } });
}
