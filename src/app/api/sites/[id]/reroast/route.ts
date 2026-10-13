import { requirePro } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { createRoast } from "@/lib/roasting";
import { getSite } from "@/lib/sites";
import { UserFacingError } from "@/lib/url";

export async function POST(req: Request, ctx: RouteContext<"/api/sites/[id]/reroast">) {
  const { id } = await ctx.params;
  try {
    const user = await requirePro();
    const site = await getSite(id, user.id);
    if (!site) throw new UserFacingError("Site not found.", 404);
    const roast = await createRoast(site.url, req.headers, { user, siteId: site.id, fresh: true });
    return Response.json({ roastId: roast.id, unchanged: Boolean(roast.unchanged) });
  } catch (err) {
    return errorResponse(err, "sites/reroast");
  }
}
