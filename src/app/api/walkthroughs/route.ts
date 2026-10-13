import { requirePro } from "@/lib/auth";
import { errorResponse, readJson } from "@/lib/http";
import { getSite } from "@/lib/sites";
import { UserFacingError } from "@/lib/url";
import { createWalkthrough } from "@/lib/walkthroughs";

/** Queues a walkthrough for a tracked site. The viewer page then starts it. */
export async function POST(req: Request) {
  const { siteId, goal } = await readJson<{ siteId: string; goal: string }>(req);
  try {
    const user = await requirePro();
    const site = await getSite(String(siteId ?? ""), user.id);
    if (!site) throw new UserFacingError("Site not found.", 404);
    const id = await createWalkthrough({
      userId: user.id,
      siteId: site.id,
      url: site.url,
      mode: site.verifiedAt ? "verified" : "readonly",
      goal: String(goal ?? "").slice(0, 300),
    });
    return Response.json({ id });
  } catch (err) {
    return errorResponse(err, "walkthroughs");
  }
}
