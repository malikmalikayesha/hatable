import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AREA_LABELS, type ReportResult } from "@/lib/ai/schemas";
import { getReport, getRoast } from "@/lib/store";
import { SiteFooter, SiteHeader } from "@/components/Logo";
import { CopyButton } from "@/components/RoastActions";
import { PrintButton } from "@/components/PrintButton";
import { ReportGenerator } from "@/components/ReportGenerator";

export const metadata: Metadata = {
  title: "Your full report",
  robots: { index: false, follow: false },
};

const SEVERITY_STYLE = {
  critical: "bg-hate text-ink",
  major: "bg-acid text-ink",
  minor: "border border-line text-paper/80",
} as const;

export default async function ReportPage({ params, searchParams }: PageProps<"/report/[token]">) {
  const { token } = await params;
  const { session_id } = await searchParams;
  const report = await getReport(token);
  if (!report) notFound();
  const roast = await getRoast(report.roastId);
  if (!roast) notFound();
  const host = new URL(roast.url).hostname.replace(/^www\./, "");

  return (
    <>
      <SiteHeader>
        <Link href={`/r/${roast.id}`} className="hover:text-paper">
          Back to the roast
        </Link>
      </SiteHeader>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 sm:px-6">
        <p className="font-mono text-xs tracking-widest text-muted uppercase">Full report · {host}</p>
        <h1 className="mt-3 font-display text-[clamp(3rem,9vw,6rem)] leading-[0.9] uppercase">
          How to make <span className="text-hate">{host}</span> less hatable
        </h1>

        {report.status === "ready" && report.result ? (
          <ReportBody result={report.result} />
        ) : (
          <ReportGenerator
            token={token}
            sessionId={typeof session_id === "string" ? session_id : null}
            initialStatus={report.status}
            initialError={report.error}
          />
        )}
      </main>
      <SiteFooter />
    </>
  );
}

function ReportBody({ result }: { result: ReportResult }) {
  return (
    <div className="mt-10 space-y-16">
      <div className="no-print flex flex-wrap gap-3">
        <PrintButton />
        <p className="self-center font-mono text-xs text-muted">Bookmark this page. The link is your access.</p>
      </div>

      <section>
        <SectionTitle kicker="The short version">Summary</SectionTitle>
        <div className="mt-6 space-y-4 text-lg leading-relaxed text-paper/90">
          {result.summary.split(/\n\s*\n/).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </section>

      <section className="border-2 border-hate bg-ink-2 p-6 shadow-[8px_8px_0_var(--hate)] sm:p-8">
        <SectionTitle kicker="Do these today">Quick wins</SectionTitle>
        <ol className="mt-6 space-y-4">
          {result.quick_wins.map((w, i) => (
            <li key={i} className="flex gap-4 text-lg">
              <span className="font-display text-3xl leading-none text-hate">{i + 1}</span>
              <span className="pt-1">{w}</span>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <SectionTitle kicker="Out of 10">Scorecard</SectionTitle>
        <ul className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2">
          {result.scores.map((s) => (
            <li key={s.area}>
              <div className="flex items-baseline justify-between">
                <span className="font-bold">{AREA_LABELS[s.area]}</span>
                <span className="font-display text-2xl text-hate">{s.score}</span>
              </div>
              <div className="mt-1.5 h-2.5 border border-line bg-ink-2">
                <div className={`h-full ${s.score >= 7 ? "bg-acid" : "bg-hate"}`} style={{ width: `${s.score * 10}%` }} />
              </div>
              <p className="mt-1.5 text-sm text-paper/70">{s.note}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <SectionTitle kicker={`${result.fixes.length} fixes, in priority order`}>The fixes</SectionTitle>
        <ol className="mt-6 space-y-4">
          {result.fixes.map((f, i) => (
            <li key={i} className="border border-line p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-2xl text-muted">{String(i + 1).padStart(2, "0")}</span>
                <span className={`px-2 py-0.5 font-mono text-[11px] font-bold tracking-widest uppercase ${SEVERITY_STYLE[f.severity]}`}>
                  {f.severity}
                </span>
                <span className="font-mono text-[11px] tracking-widest text-muted uppercase">
                  {AREA_LABELS[f.area]} · takes {f.effort}
                </span>
              </div>
              <h3 className="mt-3 text-xl font-bold">{f.title}</h3>
              <dl className="mt-3 grid gap-3 text-paper/85 sm:grid-cols-[6rem_1fr]">
                <dt className="font-mono text-xs tracking-widest text-muted uppercase sm:pt-1">Problem</dt>
                <dd>{f.problem}</dd>
                <dt className="font-mono text-xs tracking-widest text-muted uppercase sm:pt-1">Why</dt>
                <dd>{f.why}</dd>
                <dt className="font-mono text-xs tracking-widest text-hate uppercase sm:pt-1">Fix</dt>
                <dd className="text-paper">{f.fix}</dd>
              </dl>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-2 border-paper bg-paper p-6 text-ink sm:p-8">
        <p className="font-mono text-xs tracking-widest text-hate-deep uppercase">Steal these</p>
        <h2 className="mt-2 font-display text-4xl uppercase">Your copy, rewritten</h2>
        <div className="mt-6 space-y-6">
          <div>
            <p className="font-mono text-xs tracking-widest text-ink/50 uppercase">Headline options</p>
            <ul className="mt-2 space-y-3">
              {result.copy.headlines.map((h) => (
                <li key={h} className="flex items-start justify-between gap-4 border-b border-ink/15 pb-3">
                  <span className="text-2xl leading-snug font-bold">{h}</span>
                  <CopyButton text={h} />
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-mono text-xs tracking-widest text-ink/50 uppercase">Subheadline</p>
            <p className="mt-2 text-lg">{result.copy.subheadline}</p>
          </div>
          <div>
            <p className="font-mono text-xs tracking-widest text-ink/50 uppercase">Button labels</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {result.copy.ctas.map((c) => (
                <span key={c} className="bg-ink px-4 py-2 font-bold text-paper">
                  {c}
                </span>
              ))}
            </div>
          </div>
          <p className="text-sm text-ink/70">{result.copy.notes}</p>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="border border-line p-6">
          <SectionTitle kicker="Stop looking AI-generated">Vibe detox</SectionTitle>
          <ul className="mt-5 space-y-3">
            {result.vibe_detox.map((v) => (
              <li key={v} className="flex gap-3 text-paper/90">
                <span className="text-acid">✕</span>
                {v}
              </li>
            ))}
          </ul>
        </div>
        <div className="border border-line p-6">
          <SectionTitle kicker="390px of truth">Mobile</SectionTitle>
          <p className="mt-5 leading-relaxed text-paper/90">{result.mobile_notes}</p>
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle kicker="Paste into Lovable, Bolt, v0, or Cursor">The fix prompt</SectionTitle>
          <CopyButton text={result.fix_prompt} label="Copy prompt" />
        </div>
        <pre className="mt-5 overflow-x-auto border-2 border-paper bg-ink-2 p-6 font-mono text-sm leading-relaxed whitespace-pre-wrap text-paper/90">
          {result.fix_prompt}
        </pre>
        <p className="mt-4 font-mono text-xs text-muted">Then come back and roast it again. We’ll know if you cheated.</p>
      </section>
    </div>
  );
}

function SectionTitle({ kicker, children }: { kicker: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="font-mono text-xs tracking-widest text-hate uppercase">{kicker}</p>
      <h2 className="mt-1 font-display text-4xl uppercase sm:text-5xl">{children}</h2>
    </div>
  );
}
