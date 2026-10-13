import { requirePro } from "@/lib/auth";
import { errorResponse, readJson } from "@/lib/http";
import { createRoast } from "@/lib/roasting";
import { UserFacingError } from "@/lib/url";

/** Roasts 2-4 URLs (cache allowed) and returns their ids in order for the compare page. */
export async function POST(req: Request) {
  const { urls } = await readJson<{ urls: string[] }>(req);
  try {
    const user = await requirePro();
    const list = (Array.isArray(urls) ? urls : []).map((u) => String(u).trim()).filter(Boolean);
    if (list.length < 2 || list.length > 4) throw new UserFacingError("Compare 2 to 4 sites.");
    const results = await Promise.allSettled(list.map((u) => createRoast(u, req.headers, { user })));
    const failed = results.findIndex((r) => r.status === "rejected");
    if (failed !== -1) {
      const reason = (results[failed] as PromiseRejectedResult).reason;
      const message = reason instanceof UserFacingError ? reason.message : "Something broke.";
      throw new UserFacingError(`${list[failed]}: ${message}`, 422);
    }
    return Response.json({ ids: results.map((r) => (r as PromiseFulfilledResult<{ id: string }>).value.id) });
  } catch (err) {
    return errorResponse(err, "compare");
  }
}
