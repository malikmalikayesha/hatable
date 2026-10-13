import "server-only";
import { config } from "./config";
import { bindings, nowIso } from "./db";
import { randomId } from "./ids";
import { UserFacingError } from "./url";

export type WalkthroughMode = "readonly" | "verified";
export type WalkthroughStatus = "queued" | "running" | "done" | "failed";

export type Step = {
  n: number;
  action: string; // human-readable: "Clicked “Get started”"
  why: string;
  url: string;
  title: string;
  shot: boolean;
  blocked?: string;
  notes: { severity: Severity; title: string; detail: string }[];
  at: string;
};

export type Severity = "blocker" | "major" | "minor";

export type WalkthroughResult = {
  verdict: string;
  summary: string;
  reached_goal: boolean;
  furthest_point: string;
  findings: { severity: Severity; title: string; detail: string; step: number }[];
  credentials?: { email: string; password: string };
};

export type Walkthrough = {
  id: string;
  userId: string;
  siteId: string | null;
  url: string;
  mode: WalkthroughMode;
  goal: string;
  createdAt: string;
  status: WalkthroughStatus;
  startedAt: string | null;
  finishedAt: string | null;
  steps: Step[];
  result: WalkthroughResult | null;
  error: string | null;
  costCents: number | null;
};

type Row = {
  id: string;
  user_id: string;
  site_id: string | null;
  url: string;
  mode: WalkthroughMode;
  goal: string;
  created_at: string;
  status: WalkthroughStatus;
  started_at: string | null;
  finished_at: string | null;
  steps: string;
  result: string | null;
  error: string | null;
  cost_cents: number | null;
};

const toWalkthrough = (r: Row): Walkthrough => ({
  id: r.id,
  userId: r.user_id,
  siteId: r.site_id,
  url: r.url,
  mode: r.mode,
  goal: r.goal,
  createdAt: r.created_at,
  status: r.status,
  startedAt: r.started_at,
  finishedAt: r.finished_at,
  steps: JSON.parse(r.steps),
  result: r.result ? JSON.parse(r.result) : null,
  error: r.error,
  costCents: r.cost_cents,
});

export const shotKeyFor = (id: string, n: number) => `walkthroughs/${id}/${n}.jpg`;

const monthStart = () => {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString();
};

/** Runs this month that count against the quota: everything except failures. */
export async function walkthroughsUsedThisMonth(userId: string): Promise<number> {
  const { db } = await bindings();
  const row = await db
    .prepare("SELECT COUNT(*) AS n FROM walkthroughs WHERE user_id = ? AND created_at >= ? AND status != 'failed'")
    .bind(userId, monthStart())
    .first<{ n: number }>();
  return row?.n ?? 0;
}

export async function createWalkthrough(input: {
  userId: string;
  siteId: string;
  url: string;
  mode: WalkthroughMode;
  goal: string;
}): Promise<string> {
  const { db } = await bindings();
  await expireStale();
  const running = await db
    .prepare("SELECT COUNT(*) AS n FROM walkthroughs WHERE user_id = ? AND status IN ('queued', 'running')")
    .bind(input.userId)
    .first<{ n: number }>();
  if ((running?.n ?? 0) > 0) throw new UserFacingError("One walkthrough at a time. Let the agent finish its current run.", 409);
  if ((await walkthroughsUsedThisMonth(input.userId)) >= config.pro.walkthroughsPerMonth) {
    throw new UserFacingError(
      `You’ve used all ${config.pro.walkthroughsPerMonth} walkthroughs this month. They reset on the 1st.`,
      429,
    );
  }
  const id = randomId(12);
  await db
    .prepare(
      "INSERT INTO walkthroughs (id, user_id, site_id, url, mode, goal, created_at, status) VALUES (?, ?, ?, ?, ?, ?, ?, 'queued')",
    )
    .bind(id, input.userId, input.siteId, input.url, input.mode, input.goal, nowIso())
    .run();
  return id;
}

export async function getWalkthrough(id: string, userId: string): Promise<Walkthrough | null> {
  const { db } = await bindings();
  const row = await db.prepare("SELECT * FROM walkthroughs WHERE id = ? AND user_id = ?").bind(id, userId).first<Row>();
  return row ? toWalkthrough(row) : null;
}

export async function listWalkthroughs(siteId: string, userId: string): Promise<Walkthrough[]> {
  const { db } = await bindings();
  const { results } = await db
    .prepare("SELECT * FROM walkthroughs WHERE site_id = ? AND user_id = ? ORDER BY created_at DESC LIMIT 20")
    .bind(siteId, userId)
    .all<Row>();
  return results.map(toWalkthrough);
}

/** queued -> running. Returns false if someone else already started it. */
export async function claimWalkthrough(id: string): Promise<boolean> {
  const { db } = await bindings();
  const res = await db
    .prepare("UPDATE walkthroughs SET status = 'running', started_at = ? WHERE id = ? AND status = 'queued'")
    .bind(nowIso(), id)
    .run();
  return res.meta.changes === 1;
}

export async function saveSteps(id: string, steps: Step[]): Promise<void> {
  const { db } = await bindings();
  await db.prepare("UPDATE walkthroughs SET steps = ? WHERE id = ?").bind(JSON.stringify(steps), id).run();
}

export async function finishWalkthrough(id: string, steps: Step[], result: WalkthroughResult, costCents: number) {
  const { db } = await bindings();
  await db
    .prepare("UPDATE walkthroughs SET status = 'done', steps = ?, result = ?, finished_at = ?, cost_cents = ? WHERE id = ?")
    .bind(JSON.stringify(steps), JSON.stringify(result), nowIso(), costCents, id)
    .run();
}

export async function failWalkthrough(id: string, error: string, costCents: number | null = null) {
  const { db } = await bindings();
  await db
    .prepare("UPDATE walkthroughs SET status = 'failed', error = ?, finished_at = ?, cost_cents = ? WHERE id = ?")
    .bind(error.slice(0, 500), nowIso(), costCents, id)
    .run();
}

/** A run whose tab died mid-way never finishes; free the slot after 10 minutes. */
async function expireStale(): Promise<void> {
  const { db } = await bindings();
  const cutoff = new Date(Date.now() - 10 * 60_000).toISOString();
  await db
    .prepare(
      "UPDATE walkthroughs SET status = 'failed', error = 'The run was interrupted (the page was closed). It didn''t count against your quota.', finished_at = ? WHERE status IN ('queued', 'running') AND created_at < ?",
    )
    .bind(nowIso(), cutoff)
    .run();
}
