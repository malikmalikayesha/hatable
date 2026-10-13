import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { AREA_LABELS, hatabilityLabel, vibeLabel } from "@/lib/ai/schemas";
import { config } from "@/lib/config";
import { getRoast } from "@/lib/store";
import { SiteFooter, SiteHeader } from "@/components/Logo";
import { ShareBar, UnlockButton } from "@/components/RoastActions";

const loadRoast = cache(getRoast);
const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");

export async function generateMetadata({ params }: PageProps<"/r/[id]">): Promise<Metadata> {
  const { id } = await params;
  const roast = await loadRoast(id);
  if (!roast) return { title: "Roast not found" };
  const host = hostOf(roast.url);
  return {
    title: `${host} is ${roast.result.hatability}% hatable`,
    description: roast.result.verdict,
    openGraph: { title: `${host} is ${roast.result.hatability}% hatable`, description: roast.result.verdict },
  };
}

export default async function RoastPage({ params }: PageProps<"/r/[id]">) {
  const { id } = await params;
  const roast = await loadRoast(id);
  if (!roast) notFound();

  const { result, fingerprints } = roast;
  const host = hostOf(roast.url);
  const shareUrl = `${config.appUrl}/r/${roast.id}`;
  const shareText = `My app is ${result.hatability}% hatable 💀 “${result.verdict}”`;
  const price = `$${(config.report.priceCents / 100).toFixed(0)}`;
  const busted = fingerprints.items.filter((f) => f.kind === "busted");
  const evidence = fingerprints.items.filter((f) => f.kind !== "busted");
  const seen = new Set(fingerprints.items.map((f) => f.label.toLowerCase()));
  const visualTells = result.vibe_tells.filter((t) => !seen.has(t.toLowerCase()));

  return (
    <>
      <SiteHeader>
        <Link href="/" className="hover:text-paper">
          Roast another
        </Link>
      </SiteHeader>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 sm:px-6">
        {/* Verdict header */}
        <section className="grid gap-10 pt-6 lg:grid-cols-[1fr_1.05fr] lg:items-start">
          <div className="rise">
            <p className="font-mono text-xs tracking-widest text-muted uppercase">
              Roast report ·{" "}
              <a href={roast.url} target="_blank" rel="noopener noreferrer nofollow" className="text-paper underline decoration-hate decoration-2 underline-offset-4">
                {host}
              </a>
            </p>

            <div className="mt-6 flex flex-wrap items-end gap-x-8 gap-y-4">
              <div>
                <p className="font-mono text-xs tracking-widest text-muted uppercase">Hatability</p>
                <p className="font-display text-[clamp(6rem,16vw,10rem)] leading-[0.85] text-hate">
                  {result.hatability}
                  <span className="text-[0.35em] text-muted">/100</span>
                </p>
              </div>
              <div className="stamp stamp-in mb-4 px-4 py-1.5 font-display text-3xl tracking-wider text-hate uppercase">
                {hatabilityLabel(result.hatability)}
              </div>
            </div>

            <blockquote className="mt-8 border-l-4 border-hate pl-5 text-2xl leading-snug font-bold text-paper sm:text-3xl">
              “{result.verdict}”
            </blockquote>

            <div className="mt-8">
              <div className="flex items-baseline justify-between font-mono text-xs tracking-widest uppercase">
                <span className="text-muted">Vibe-coded</span>
                <span className="text-paper">
                  {result.vibe_coded}% · {vibeLabel(result.vibe_coded)}
                </span>
              </div>
              <div className="mt-2 h-3 border border-line bg-ink-2">
                <div className="h-full bg-acid" style={{ width: `${result.vibe_coded}%` }} />
              </div>
            </div>

            {fingerprints.builtWith && (
              <p className="mt-6 inline-flex items-center gap-2 bg-acid px-3 py-1.5 font-mono text-xs font-bold tracking-widest text-ink uppercase">
                Busted: built with {fingerprints.builtWith}
              </p>
            )}
          </div>

          <Screenshot roastId={roast.id} hasShot={roast.hasShot} host={host} />
        </section>

        {/* Burns */}
        <section className="mt-20">
          <h2 className="font-display text-5xl uppercase">The burns</h2>
          <ol className="mt-8 border-2 border-paper bg-paper text-ink">
            {result.burns.map((b, i) => (
              <li
                key={i}
                className="rise grid gap-x-8 gap-y-2 border-b border-ink/15 p-6 last:border-b-0 sm:grid-cols-[4rem_16rem_1fr] sm:p-8"
                style={{ animationDelay: `${i * 90}ms` }}
              >
                <span className="font-display text-5xl leading-none text-hate-deep">{i + 1}</span>
                <h3 className="text-2xl leading-tight font-bold">{b.title}</h3>
                <p className="text-lg leading-relaxed text-ink/80">{b.burn}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Evidence + nice thing */}
        <section className="mt-12 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div className="border border-line p-6">
            <h2 className="font-mono text-xs tracking-widest text-muted uppercase">The receipts</h2>
            {busted.length + evidence.length + visualTells.length === 0 ? (
              <p className="mt-4 text-paper/70">No template fingerprints. Annoyingly original.</p>
            ) : (
              <ul className="mt-4 flex flex-wrap gap-2">
                {busted.map((f) => (
                  <li key={f.id} className="bg-acid px-2.5 py-1 font-mono text-xs font-bold text-ink">
                    {f.label}
                  </li>
                ))}
                {evidence.map((f) => (
                  <li key={f.id} className="border border-line px-2.5 py-1 font-mono text-xs text-paper/85">
                    {f.label}
                  </li>
                ))}
                {visualTells.map((t) => (
                  <li key={t} className="border border-dashed border-line px-2.5 py-1 font-mono text-xs text-paper/70">
                    {t}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="border border-line p-6">
            <h2 className="font-mono text-xs tracking-widest text-muted uppercase">One thing we don’t hate</h2>
            <p className="mt-4 text-lg leading-relaxed text-paper/90">{result.one_nice_thing}</p>
          </div>
        </section>

        {/* Locked issues + CTA */}
        <section className="mt-20 grid gap-8 border-2 border-hate bg-ink-2 p-6 shadow-[10px_10px_0_var(--hate)] sm:p-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <h2 className="font-display text-4xl leading-none uppercase sm:text-5xl">
              We found {result.issues.length} more things to hate.
            </h2>
            <ul className="mt-6 space-y-2" aria-label="Locked issues">
              {result.issues.map((issue, i) => (
                <li key={i} className="flex items-center gap-3 border-b border-line pb-2">
                  <span aria-hidden="true">🔒</span>
                  <span className="w-24 shrink-0 font-mono text-[11px] tracking-widest text-muted uppercase sm:w-28">
                    {AREA_LABELS[issue.area]}
                  </span>
                  <span
                    className="h-3 min-w-0 flex-1 bg-paper/60 blur-[4px]"
                    style={{ maxWidth: `${Math.max(30, Math.min(100, issue.title.length * 2.6))}%` }}
                    aria-hidden="true"
                  />
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col justify-center">
            <p className="font-mono text-xs tracking-widest text-hate uppercase">The full report</p>
            <ul className="mt-4 space-y-2.5 text-paper/90">
              {[
                "Every issue, ranked by what costs you the most users",
                "Your headline, subheadline, and buttons, rewritten",
                "A mobile teardown",
                "A vibe detox so it stops looking AI-generated",
                "A fix prompt to paste into Lovable, Bolt, v0, or Cursor",
              ].map((item) => (
                <li key={item} className="flex gap-3">
                  <span className="text-hate">✕</span>
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <UnlockButton roastId={roast.id} price={price} />
              <p className="mt-3 text-center font-mono text-xs text-muted">
                One-time {price}. Written by a much smarter, much more expensive AI.
              </p>
            </div>
          </div>
        </section>

        {/* Share */}
        <section className="mt-20 grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div>
            <h2 className="font-display text-4xl uppercase sm:text-5xl">Share your shame</h2>
            <p className="mt-3 text-paper/70">
              Founders who post their roast get roasted harder in the replies. Builds character.
            </p>
          </div>
          <ShareBar url={shareUrl} text={shareText} />
        </section>
      </main>

      <SiteFooter />
    </>
  );
}

function Screenshot({ roastId, hasShot, host }: { roastId: string; hasShot: boolean; host: string }) {
  return (
    <figure className="relative -rotate-1 border-2 border-paper bg-ink-2 shadow-[10px_10px_0_var(--hate)]">
      <div className="flex items-center gap-2 border-b-2 border-paper bg-paper px-3 py-2">
        <span className="h-2.5 w-2.5 rounded-full bg-hate" />
        <span className="h-2.5 w-2.5 rounded-full bg-ink/30" />
        <span className="h-2.5 w-2.5 rounded-full bg-ink/30" />
        <span className="ml-3 truncate font-mono text-xs text-ink/60">{host}</span>
      </div>
      {hasShot ? (
        // eslint-disable-next-line @next/next/no-img-element -- served from R2 via our own route
        <img
          src={`/api/shot/${roastId}`}
          alt={`Screenshot of ${host} above the fold`}
          className="block aspect-[16/10] w-full object-cover object-top"
        />
      ) : (
        <div className="flex aspect-[16/10] items-center justify-center p-8 text-center font-mono text-sm text-muted">
          No screenshot this time. We roasted the words instead.
        </div>
      )}
    </figure>
  );
}
