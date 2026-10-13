import { shotKey } from "@/lib/roasting";
import { getScreenshot } from "@/lib/store";

export async function GET(_req: Request, ctx: RouteContext<"/api/shot/[id]">) {
  const { id } = await ctx.params;
  if (!/^[a-z0-9]{6,20}$/.test(id)) return new Response("Not found", { status: 404 });
  const bytes = await getScreenshot(shotKey(id));
  if (!bytes) return new Response("Not found", { status: 404 });
  return new Response(bytes, {
    headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable" },
  });
}
