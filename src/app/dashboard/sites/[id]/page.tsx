import type { Metadata } from "next";
import Link from "next/link";
import { fmtDate } from "@/lib/format";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { hatabilityLabel } from "@/lib/ai/schemas";
import { getSite, verificationMeta, verificationTxt } from "@/lib/sites";
import { roastsForSite } from "@/lib/store";
import { SiteFooter, SiteHeader } from "@/components/Logo";
import { CopyButton } from "@/components/RoastActions";
import { AutoReroastToggle, ReroastButton, RemoveSiteButton, VerifyButton } from "@/components/DashboardActions";
import { ScoreChart } from "@/components/ScoreChart";
import { StartWalkthrough } from "@/components/WalkthroughViewer";
import { config } from "@/lib/config";
import { listWalkthroughs, walkthroughsUsedThisMonth } from "@/lib/walkthroughs";

export const metadata: Metadata = { title: "Site", robots: { index: false } };

export default async function SitePage({ params }: PageProps<"/dashboard/sites/[id]">) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect(`/login?next=/dashboard/sites/${id}`);
  if (user.plan !== "pro") redirect("/dashboard");
  const site = await getSite(id, user.id);
  if (!site) notFound();

  const [history, walkthroughs, used] = await Promise.all([
    roastsForSite(site.id),
    listWalkthroughs(site.id, user.id),
    walkthroughsUsedThisMonth(user.id),
  ]);
  const latest = history[history.length - 1];
  const first = history[0];
  const host = new URL(site.url).hostname.replace(/^www\./, "");

  return (
    <>
      <SiteHeader>
        <Link href="/dashboard" className="hover:text-paper">
          ← All sites
        </Link>
      </SiteHeader>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 sm:px-6">
        <p className="font-mono text-xs tracking-widest text-muted uppercase">
          Tracked site · {site.verifiedAt ? "✓ verified owner" : "unverified"}
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-display text-[clamp(3rem,8vw,5.5rem)] leading-none break-all uppercase">{host}</h1>
          <div className="flex flex-wrap items-center gap-5">
            <AutoReroastToggle siteId={site.id} initial={site.autoReroast} />
            <ReroastButton siteId={site.id} />
          </div>
        </div>

        <section className="mt-10 grid gap-8 lg:grid-cols-[0.6fr_1.4fr]">
          <div className="border-2 border-line p-6">
            <p className="font-mono text-[11px] tracking-widest text-muted uppercase">Now</p>
            <p className="font-display text-8xl leading-none text-hate">{latest?.result.hatability ?? "–"}</p>
            {latest && <p className="mt-1 font-display text-2xl uppercase">{hatabilityLabel(latest.result.hatability)}</p>}
            {first && latest && first.id !== latest.id && (
              <p className={`mt-4 font-mono text-sm ${latest.result.hatability <= first.result.hatability ? "text-acid" : "text-hate"}`}>
                {first.result.hatability} → {latest.result.hatability} since{" "}
                {fmtDate(first.createdAt)}
              </p>
            )}
            {latest && (
              <Link href={`/r/${latest.id}`} className="mt-6 inline-block font-mono text-xs tracking-widest uppercase underline decoration-hate underline-offset-4">
                Open latest roast →
              </Link>
            )}
          </div>
          <div className="border-2 border-line p-4 sm:p-6">
            <h2 className="font-mono text-[11px] tracking-widest text-muted uppercase">Hatability over time</h2>
            {history.length >= 2 ? (
              <ScoreChart
                points={history.map((r) => ({ id: r.id, at: r.createdAt, score: r.result.hatability, verdict: r.result.verdict }))}
              />
            ) : (
              <p className="py-16 text-center text-paper/60">
                One roast so far. The chart appears after the next one (weekly, or hit re-roast).
              </p>
            )}
          </div>
        </section>

        <section className="mt-16">
          <h2 className="font-display text-4xl uppercase">Roast log</h2>
          <ol className="mt-6 divide-y divide-line border-y border-line">
            {[...history].reverse().map((r) => (
              <li key={r.id}>
                <Link href={`/r/${r.id}`} className="flex items-baseline gap-5 py-4 hover:bg-ink-2">
                  <span className="w-12 shrink-0 text-right font-display text-3xl text-hate">{r.result.hatability}</span>
                  <span className="min-w-0 flex-1 text-paper/85">“{r.result.verdict}”</span>
                  <span className="hidden shrink-0 font-mono text-xs text-muted sm:block">
                    {fmtDate(r.createdAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-16 grid gap-10 border-2 border-line p-6 sm:p-8 lg:grid-cols-[1fr_1fr]">
          <div>
            <p className="font-mono text-xs tracking-widest text-hate uppercase">Agent walkthrough</p>
            <h2 className="mt-2 font-display text-4xl uppercase">Send in a stranger</h2>
            <p className="mt-3 text-paper/75">
              An AI opens a real browser and tries to use your site like a first-time visitor, clicking, reading, and
              noting every place it gets confused or stuck. You watch it live.
            </p>
            <div className="mt-6">
              <StartWalkthrough
                siteId={site.id}
                verified={Boolean(site.verifiedAt)}
                remaining={Math.max(0, config.pro.walkthroughsPerMonth - used)}
              />
            </div>
          </div>
          <div>
            <h3 className="font-mono text-[11px] tracking-widest text-muted uppercase">Past walkthroughs</h3>
            {walkthroughs.length === 0 ? (
              <p className="mt-4 text-paper/60">None yet.</p>
            ) : (
              <ol className="mt-4 divide-y divide-line border-y border-line">
                {walkthroughs.map((wt) => (
                  <li key={wt.id}>
                    <Link href={`/walkthroughs/${wt.id}`} className="block py-3 hover:bg-ink-2">
                      <p className="font-mono text-[11px] tracking-widest text-muted uppercase">
                        {fmtDate(wt.createdAt)} · {wt.status}
                        {wt.result && ` · ${wt.result.findings.length} findings`}
                      </p>
                      <p className="mt-1 line-clamp-2 text-paper/85">
                        {wt.result ? `“${wt.result.verdict}”` : wt.error ?? wt.goal ?? "In progress"}
                      </p>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>

        {!site.verifiedAt && (
          <section className="mt-16 border-2 border-paper bg-ink-2 p-6 sm:p-8">
            <h2 className="font-display text-4xl uppercase">Prove it’s yours</h2>
            <p className="mt-3 max-w-2xl text-paper/80">
              Verified sites let the walkthrough agent sign up and fill in forms like a real user. Without it, the agent
              only clicks around. Add <span className="font-bold text-paper">either</span> of these, then verify.
            </p>
            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              <div className="min-w-0">
                <p className="font-mono text-[11px] tracking-widest text-muted uppercase">Option 1 · meta tag in your homepage &lt;head&gt;</p>
                <div className="mt-2 flex items-start gap-3">
                  <code className="min-w-0 flex-1 overflow-x-auto border border-line bg-ink p-3 font-mono text-xs whitespace-nowrap">
                    {verificationMeta(site)}
                  </code>
                  <CopyButton text={verificationMeta(site)} />
                </div>
              </div>
              <div className="min-w-0">
                <p className="font-mono text-[11px] tracking-widest text-muted uppercase">Option 2 · DNS TXT record on {new URL(site.url).hostname}</p>
                <div className="mt-2 flex items-start gap-3">
                  <code className="min-w-0 flex-1 overflow-x-auto border border-line bg-ink p-3 font-mono text-xs whitespace-nowrap">
                    {verificationTxt(site)}
                  </code>
                  <CopyButton text={verificationTxt(site)} />
                </div>
              </div>
            </div>
            <p className="mt-4 font-mono text-xs text-muted">
              Built with Lovable, Bolt or v0? Ask it: “add this meta tag to the head of index.html”.
            </p>
            <div className="mt-6">
              <VerifyButton siteId={site.id} />
            </div>
          </section>
        )}

        <div className="mt-16 border-t border-line pt-6">
          <RemoveSiteButton siteId={site.id} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
