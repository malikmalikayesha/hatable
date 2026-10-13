import type { Metadata } from "next";
import Link from "next/link";
import { fmtDate } from "@/lib/format";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { config } from "@/lib/config";
import { listSites } from "@/lib/sites";
import { roastsForSite } from "@/lib/store";
import { SiteFooter, SiteHeader } from "@/components/Logo";
import { LogoutButton } from "@/components/LoginForm";
import { AddSiteForm, CompareForm, ManageBillingButton, UpgradeButton } from "@/components/DashboardActions";
import { Sparkline } from "@/components/ScoreChart";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");

export default async function Dashboard({ searchParams }: PageProps<"/dashboard">) {
  const user = await currentUser();
  if (!user) redirect("/login?next=/dashboard");
  const { upgraded } = await searchParams;
  const pro = user.plan === "pro";
  const price = `$${(config.pro.priceCents / 100).toFixed(0)}`;

  const sites = pro ? await listSites(user.id) : [];
  const histories = await Promise.all(sites.map((s) => roastsForSite(s.id, 12)));

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs tracking-widest text-muted uppercase">{user.email}</p>
            <h1 className="mt-2 font-display text-6xl uppercase">
              Dashboard {pro && <span className="text-hate">Pro</span>}
            </h1>
          </div>
          <div className="flex items-center gap-5 font-mono text-xs tracking-widest text-muted uppercase">
            {pro && <ManageBillingButton />}
            <LogoutButton />
          </div>
        </div>

        {upgraded && pro && (
          <p className="rise mt-6 bg-acid px-4 py-3 font-bold text-ink">
            Welcome to Pro. Track a site below and we’ll keep roasting it every week.
          </p>
        )}

        {!pro ? (
          <UpgradePanel price={price} />
        ) : (
          <>
            <section className="mt-12">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <h2 className="font-display text-4xl uppercase">Your sites</h2>
                <p className="font-mono text-xs text-muted">
                  {sites.length}/10 tracked · re-roasted weekly
                </p>
              </div>
              <div className="mt-6 max-w-2xl">
                <AddSiteForm />
              </div>

              {sites.length === 0 ? (
                <p className="mt-10 border border-dashed border-line p-8 text-center text-paper/70">
                  Nothing tracked yet. Add your site above; we’ll roast it now and every week after.
                </p>
              ) : (
                <ul className="mt-8 grid gap-5 md:grid-cols-2">
                  {sites.map((site, i) => {
                    const history = histories[i];
                    const delta =
                      site.latestScore !== null && site.previousScore !== null ? site.latestScore - site.previousScore : null;
                    return (
                      <li key={site.id}>
                        <Link
                          href={`/dashboard/sites/${site.id}`}
                          className="group block border-2 border-line bg-ink-2 p-6 transition-colors hover:border-paper"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0">
                              <p className="truncate font-mono text-sm text-paper">{host(site.url)}</p>
                              <p className="mt-1 font-mono text-[11px] tracking-widest text-muted uppercase">
                                {site.verifiedAt ? "✓ Verified" : "Unverified"} ·{" "}
                                {site.lastRoastAt ? `roasted ${fmtDate(site.lastRoastAt)}` : "not roasted yet"}
                              </p>
                            </div>
                            <span className="font-mono text-xs text-muted group-hover:text-paper">Open →</span>
                          </div>
                          <div className="mt-5 flex items-end justify-between gap-4">
                            <div>
                              <p className="font-mono text-[11px] tracking-widest text-muted uppercase">Hatability</p>
                              <p className="font-display text-6xl leading-none text-hate">{site.latestScore ?? "–"}</p>
                              {delta !== null && delta !== 0 && (
                                <p className={`mt-1 font-mono text-xs ${delta < 0 ? "text-acid" : "text-hate"}`}>
                                  {delta < 0 ? `▼ ${-delta} less hatable` : `▲ ${delta} more hatable`}
                                </p>
                              )}
                            </div>
                            <Sparkline
                              points={history.map((r) => ({
                                id: r.id,
                                at: r.createdAt,
                                score: r.result.hatability,
                                verdict: r.result.verdict,
                              }))}
                            />
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="mt-20 grid gap-10 border-t border-line pt-12 lg:grid-cols-[0.8fr_1.2fr]">
              <div>
                <h2 className="font-display text-4xl uppercase">Roast your rivals</h2>
                <p className="mt-3 text-paper/70">
                  Put your site next to up to three competitors. Same judge, same rubric, no mercy for anyone.
                </p>
              </div>
              <CompareForm defaultUrl={sites[0] ? host(sites[0].url) : ""} />
            </section>
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}

function UpgradePanel({ price }: { price: string }) {
  return (
    <section className="mt-12 grid gap-10 border-2 border-hate bg-ink-2 p-6 shadow-[10px_10px_0_var(--hate)] sm:p-10 lg:grid-cols-[1.1fr_0.9fr]">
      <div>
        <p className="font-mono text-xs tracking-widest text-hate uppercase">Hatable Pro</p>
        <h2 className="mt-2 font-display text-5xl leading-[0.95] uppercase">Hate professionally.</h2>
        <ul className="mt-6 space-y-3 text-paper/90">
          {[
            "Unlimited roasts (fair use)",
            "Score history: watch your hatability drop as you fix things",
            "Weekly auto re-roasts of your tracked sites",
            "Roast up to 3 competitors side by side",
            `${config.pro.walkthroughsPerMonth} agent walkthroughs a month: an AI clicks through your app like a real user`,
          ].map((f) => (
            <li key={f} className="flex gap-3">
              <span className="text-hate">✕</span>
              {f}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col justify-center">
        <p className="font-display text-8xl leading-none">
          {price}
          <span className="text-3xl text-muted">/mo</span>
        </p>
        <p className="mt-2 font-mono text-xs text-muted">Cancel anytime. Full reports stay $9 each.</p>
        <div className="mt-8">
          <UpgradeButton label="Go Pro" />
        </div>
      </div>
    </section>
  );
}
