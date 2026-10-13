import { requireUser } from "@/lib/auth";
import { startProCheckout } from "@/lib/billing";
import { errorResponse } from "@/lib/http";

export async function POST() {
  try {
    return Response.json({ url: await startProCheckout(await requireUser()) });
  } catch (err) {
    return errorResponse(err, "billing/checkout");
  }
}
