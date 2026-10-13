import "server-only";
import type Stripe from "stripe";
import { config } from "./config";
import { stripe } from "./stripe";
import { getUser, getUserByCustomer, setStripeCustomer, setSubscription, type User } from "./users";
import { UserFacingError } from "./url";

/** Starts a Pro subscription. Returns where to send the browser. */
export async function startProCheckout(user: User): Promise<string> {
  if (user.plan === "pro") throw new UserFacingError("You're already Pro. We can't hate you any harder.");

  const s = stripe();
  if (!s) {
    if (!config.pro.allowFreeUpgrade) throw new UserFacingError("Payments aren't set up yet. Check back soon.", 503);
    const end = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    await setSubscription(user.id, { id: "dev", status: "active", currentPeriodEnd: end });
    return "/dashboard?upgraded=1";
  }

  let customerId = user.stripeCustomerId;
  if (!customerId) {
    const customer = await s.customers.create({ email: user.email, metadata: { user_id: user.id } });
    customerId = customer.id;
    await setStripeCustomer(user.id, customerId);
  }

  const session = await s.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: config.pro.priceCents,
          recurring: { interval: "month" },
          product_data: {
            name: "Hatable Pro",
            description: `Unlimited roasts, score history, competitor roasts, weekly re-roasts, ${config.pro.walkthroughsPerMonth} agent walkthroughs a month.`,
          },
        },
      },
    ],
    allow_promotion_codes: true,
    subscription_data: { metadata: { user_id: user.id } },
    metadata: { user_id: user.id },
    success_url: `${config.appUrl}/dashboard?upgraded=1`,
    cancel_url: `${config.appUrl}/dashboard`,
  });
  if (!session.url) throw new Error("Stripe returned no checkout URL");
  return session.url;
}

/** Stripe's hosted page for changing card, invoices, and cancelling. */
export async function billingPortalUrl(user: User): Promise<string> {
  const s = stripe();
  if (!s) {
    if (!config.pro.allowFreeUpgrade) throw new UserFacingError("Billing isn't set up yet.", 503);
    // Dev without Stripe: the "manage" button just cancels.
    await setSubscription(user.id, { id: null, status: "canceled", currentPeriodEnd: null });
    return "/dashboard";
  }
  if (!user.stripeCustomerId) throw new UserFacingError("No billing account yet. Upgrade first.");
  const portal = await s.billingPortal.sessions.create({
    customer: user.stripeCustomerId,
    return_url: `${config.appUrl}/dashboard`,
  });
  return portal.url;
}

/** Mirrors a Stripe subscription onto the user's plan. Called from the webhook. */
export async function syncSubscription(sub: Stripe.Subscription): Promise<void> {
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const user = (sub.metadata?.user_id && (await getUser(sub.metadata.user_id))) || (await getUserByCustomer(customerId));
  if (!user) {
    console.warn(`[billing] no user for customer ${customerId}`);
    return;
  }
  if (!user.stripeCustomerId) await setStripeCustomer(user.id, customerId);
  const periodEnd = sub.items.data[0]?.current_period_end;
  await setSubscription(user.id, {
    id: sub.id,
    status: sub.status,
    currentPeriodEnd: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
  });
}
