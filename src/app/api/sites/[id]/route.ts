import { requirePro } from "@/lib/auth";
import { errorResponse, readJson } from "@/lib/http";
import { deleteSite, getSite, setAutoReroast } from "@/lib/sites";
import { UserFacingError } from "@/lib/url";

type Ctx = RouteContext<"/api/sites/[id]">;

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const { autoReroast } = await readJson<{ autoReroast: boolean }>(req);
  try {
    const user = await requirePro();
    if (!(await getSite(id, user.id))) throw new UserFacingError("Site not found.", 404);
    await setAutoReroast(id, user.id, Boolean(autoReroast));
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err, "sites/patch");
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    const user = await requirePro();
    await deleteSite(id, user.id);
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err, "sites/delete");
  }
}
