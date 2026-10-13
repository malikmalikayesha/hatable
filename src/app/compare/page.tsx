import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hatabilityLabel, vibeLabel } from "@/lib/ai/schemas";
import { getRoast, type Roast } from "@/lib/store";
import { SiteFooter, SiteHeader } from "@/components/Logo";

export const metadata: Metadata = { title: "Side-by-side roast" };

const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");

export default async function ComparePage({ searchParams }: PageProps<"/compare">) {
  const { r } = await searchParams;
  const ids = (typeof r === "string" ? r.split(",") : []).filter((id) => /^[a-z0-9]{6,20}$/.test(id)).slice(0, 4);
  const roasts = (await Promise.all(ids.map((id) => getRoast(id)))).filter((x): x is Roast => Boolean(x));
  if (roasts.length < 2) notFound();

  const best = Math.min(...roasts.map((x) => x.result.hatability));
  const cols = roasts.length === 2 ? "md:grid-cols-2" : roasts.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2 xl:grid-cols-4";

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 sm:px-6">
        <p className="font-mono text-xs tracking-widest text-muted uppercase">Side by side · same judge, same rubric</p>
        <h1 className="mt-2 font-display text-[clamp(3rem,8vw,6rem)] leading-[0.9] uppercase">
          Who’s <span className="text-hate">least</span> hatable?
        </h1>

        <div className={`mt-12 grid gap-5 ${cols}`}>
          {roasts.map((x, i) => {
            const winner = x.result.hatability === best;
            return (
              <article
                key={x.id}
                className={`relative flex flex-col border-2 p-5 ${winner ? "border-acid shadow-[8px_8px_0_var(--acid)]" : "border-line"}`}
              >
                {winner && (
                  <span className="absolute -top-3 left-4 bg-acid px-2 py-0.5 font-mono text-[11px] font-bold tracking-widest text-ink uppercase">
                    Least hatable
                  </span>
                )}
                <p className="font-mono text-[11px] tracking-widest text-muted uppercase">{i === 0 ? "You" : `Rival ${i}`}</p>
                <p className="mt-1 truncate font-mono text-sm text-paper">{host(x.url)}</p>
                {x.hasShot && (
                  // eslint-disable-next-line @next/next/no-img-element -- served from R2 via our own route
                  <img src={`/api/shot/${x.id}`} alt={`${host(x.url)} above the fold`} className="mt-4 aspect-[16/10] w-full border border-line object-cover object-top" />
                )}
                <div className="mt-4 flex items-end justify-between">
                  <p className="font-display text-7xl leading-none text-hate">{x.result.hatability}</p>
                  <p className="text-right font-mono text-[11px] tracking-widest text-muted uppercase">
                    {hatabilityLabel(x.result.hatability)}
                    <br />
                    vibe-coded {x.result.vibe_coded}% · {vibeLabel(x.result.vibe_coded)}
                  </p>
                </div>
                <p className="mt-4 text-lg leading-snug font-bold">“{x.result.verdict}”</p>
                <ol className="mt-4 space-y-2 border-t border-line pt-4 text-sm text-paper/80">
                  {x.result.burns.map((b, j) => (
                    <li key={j}>
                      <span className="font-bold text-hate">{String(j + 1).padStart(2, "0")} · </span>
                      {b.title}
                    </li>
                  ))}
                </ol>
                <Link href={`/r/${x.id}`} className="mt-auto pt-6 font-mono text-xs tracking-widest uppercase underline decoration-hate underline-offset-4">
                  Full roast →
                </Link>
              </article>
            );
          })}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
