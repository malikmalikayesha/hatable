import { requirePro } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { getSite, verifySite } from "@/lib/sites";
import { UserFacingError } from "@/lib/url";

export async function POST(_req: Request, ctx: RouteContext<"/api/sites/[id]/verify">) {
  const { id } = await ctx.params;
  try {
    const user = await requirePro();
    const site = await getSite(id, user.id);
    if (!site) throw new UserFacingError("Site not found.", 404);
    return Response.json(await verifySite(site));
  } catch (err) {
    return errorResponse(err, "sites/verify");
  }
}
