import { requirePro } from "@/lib/auth";
import { errorResponse, readJson } from "@/lib/http";
import { createRoast } from "@/lib/roasting";
import { createSite } from "@/lib/sites";

/** Track a new site and roast it straight away. */
export async function POST(req: Request) {
  const { url } = await readJson<{ url: string }>(req);
  try {
    const user = await requirePro();
    const site = await createSite(user, String(url ?? ""));
    const roast = await createRoast(site.url, req.headers, { user, siteId: site.id, fresh: true });
    return Response.json({ siteId: site.id, roastId: roast.id });
  } catch (err) {
    return errorResponse(err, "sites");
  }
}
