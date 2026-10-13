import { requireUser } from "@/lib/auth";
import { billingPortalUrl } from "@/lib/billing";
import { errorResponse } from "@/lib/http";

export async function POST() {
  try {
    return Response.json({ url: await billingPortalUrl(await requireUser()) });
  } catch (err) {
    return errorResponse(err, "billing/portal");
  }
}
