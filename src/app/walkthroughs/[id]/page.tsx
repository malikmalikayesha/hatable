import type { Metadata } from "next";
import Link from "next/link";
import { fmtDate, fmtTime } from "@/lib/format";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getWalkthrough } from "@/lib/walkthroughs";
import { SiteFooter, SiteHeader } from "@/components/Logo";
import { WalkthroughViewer } from "@/components/WalkthroughViewer";

export const metadata: Metadata = { title: "Walkthrough", robots: { index: false } };

export default async function WalkthroughPage({ params }: PageProps<"/walkthroughs/[id]">) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect(`/login?next=/walkthroughs/${id}`);
  const w = await getWalkthrough(id, user.id);
  if (!w) notFound();
  const host = new URL(w.url).hostname.replace(/^www\./, "");

  return (
    <>
      <SiteHeader>
        {w.siteId && (
          <Link href={`/dashboard/sites/${w.siteId}`} className="hover:text-paper">
            ← {host}
          </Link>
        )}
      </SiteHeader>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 sm:px-6">
        <p className="font-mono text-xs tracking-widest text-muted uppercase">
          Agent walkthrough · {w.mode === "verified" ? "verified, full access" : "read-only"} ·{" "}
          {fmtDate(w.createdAt)}, {fmtTime(w.createdAt)}
        </p>
        <h1 className="mt-2 font-display text-[clamp(3rem,8vw,5.5rem)] leading-[0.9] uppercase">
          A stranger tries <span className="text-hate">{host}</span>
        </h1>
        {w.goal && <p className="mt-4 max-w-3xl text-lg text-paper/75">Goal: {w.goal}</p>}
        <WalkthroughViewer initial={w} />
      </main>
      <SiteFooter />
    </>
  );
}
