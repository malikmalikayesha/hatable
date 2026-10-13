import "server-only";
import Stripe from "stripe";
import { config } from "./config";

let client: Stripe | null = null;

/** Fetch-based client so it runs on Workers as well as Node. */
export function stripe(): Stripe | null {
  if (!config.stripe.secretKey) return null;
  return (client ??= new Stripe(config.stripe.secretKey, { httpClient: Stripe.createFetchHttpClient() }));
}

export async function verifyWebhook(payload: string, signature: string): Promise<Stripe.Event> {
  const s = stripe();
  if (!s || !config.stripe.webhookSecret) throw new Error("Stripe webhook is not configured");
  return s.webhooks.constructEventAsync(
    payload,
    signature,
    config.stripe.webhookSecret,
    undefined,
    Stripe.createSubtleCryptoProvider(),
  );
}
