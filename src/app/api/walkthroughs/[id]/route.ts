import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { UserFacingError } from "@/lib/url";
import { getWalkthrough } from "@/lib/walkthroughs";

export async function GET(_req: Request, ctx: RouteContext<"/api/walkthroughs/[id]">) {
  const { id } = await ctx.params;
  try {
    const user = await requireUser();
    const w = await getWalkthrough(id, user.id);
    if (!w) throw new UserFacingError("Walkthrough not found.", 404);
    return Response.json(w, { headers: { "cache-control": "no-store" } });
  } catch (err) {
    return errorResponse(err, "walkthroughs/get");
  }
}
