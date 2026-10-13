import { config } from "@/lib/config";
import { createRoast } from "@/lib/roasting";
import { markSiteRoasted, sitesDueForReroast } from "@/lib/sites";
import { getUser } from "@/lib/users";

/**
 * Weekly re-roasts for Pro users' tracked sites. Called hourly by the Worker's cron
 * trigger (see worker.ts) with the CRON_SECRET; handles a small batch per run.
 */
export async function POST(req: Request) {
  if (!config.cronSecret || req.headers.get("authorization") !== `Bearer ${config.cronSecret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const due = await sitesDueForReroast(8);
  const done: string[] = [];
  for (const { site, userId } of due) {
    try {
      const user = await getUser(userId);
      await createRoast(site.url, req.headers, { user, siteId: site.id, fresh: true, scheduled: true });
      done.push(site.id);
    } catch (err) {
      console.error(`[cron] re-roast failed for ${site.url}:`, (err as Error).message);
      // Count it as attempted so a site that's down isn't retried every hour.
      await markSiteRoasted(site.id, new Date().toISOString());
    }
  }
  return Response.json({ due: due.length, reroasted: done.length });
}
