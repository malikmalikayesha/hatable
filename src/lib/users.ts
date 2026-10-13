import "server-only";
import { bindings, nowIso } from "./db";
import { randomId } from "./ids";

export type Plan = "free" | "pro";

export type User = {
  id: string;
  email: string;
  createdAt: string;
  plan: Plan;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  subscriptionStatus: string | null;
  currentPeriodEnd: string | null;
};

type UserRow = {
  id: string;
  email: string;
  created_at: string;
  plan: Plan;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  subscription_status: string | null;
  current_period_end: string | null;
};

const toUser = (r: UserRow): User => ({
  id: r.id,
  email: r.email,
  createdAt: r.created_at,
  plan: r.plan,
  stripeCustomerId: r.stripe_customer_id,
  stripeSubscriptionId: r.stripe_subscription_id,
  subscriptionStatus: r.subscription_status,
  currentPeriodEnd: r.current_period_end,
});

export async function getUser(id: string): Promise<User | null> {
  const { db } = await bindings();
  const row = await db.prepare("SELECT * FROM users WHERE id = ?").bind(id).first<UserRow>();
  return row ? toUser(row) : null;
}

export async function getUserByCustomer(customerId: string): Promise<User | null> {
  const { db } = await bindings();
  const row = await db.prepare("SELECT * FROM users WHERE stripe_customer_id = ?").bind(customerId).first<UserRow>();
  return row ? toUser(row) : null;
}

/** Finds the account for an email, creating it on first login. */
export async function upsertUserByEmail(email: string): Promise<User> {
  const { db } = await bindings();
  await db
    .prepare("INSERT INTO users (id, email, created_at) VALUES (?, ?, ?) ON CONFLICT (email) DO NOTHING")
    .bind(randomId(16), email, nowIso())
    .run();
  const row = await db.prepare("SELECT * FROM users WHERE email = ?").bind(email).first<UserRow>();
  return toUser(row!);
}

export async function setStripeCustomer(userId: string, customerId: string): Promise<void> {
  const { db } = await bindings();
  await db.prepare("UPDATE users SET stripe_customer_id = ? WHERE id = ?").bind(customerId, userId).run();
}

export async function setSubscription(
  userId: string,
  sub: { id: string | null; status: string | null; currentPeriodEnd: string | null },
): Promise<void> {
  const active = sub.status === "active" || sub.status === "trialing" || sub.status === "past_due";
  const { db } = await bindings();
  await db
    .prepare(
      "UPDATE users SET plan = ?, stripe_subscription_id = ?, subscription_status = ?, current_period_end = ? WHERE id = ?",
    )
    .bind(active ? "pro" : "free", sub.id, sub.status, sub.currentPeriodEnd, userId)
    .run();
}

export const isPro = (user: User | null): user is User => user?.plan === "pro";
