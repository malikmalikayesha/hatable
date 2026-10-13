import Link from "next/link";
import { BrokenHeart, SiteFooter, SiteHeader } from "@/components/Logo";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-3xl flex-1 flex-col items-center justify-center px-4 py-24 text-center">
        <BrokenHeart className="h-16 w-16" />
        <h1 className="mt-6 font-display text-7xl uppercase">404</h1>
        <p className="mt-4 text-lg text-paper/80">This page doesn’t exist. Somehow still more useful than most landing pages.</p>
        <Link href="/" className="mt-8 bg-hate px-6 py-3 font-display text-xl tracking-wide text-ink uppercase hover:bg-paper">
          Roast something real
        </Link>
      </main>
      <SiteFooter />
    </>
  );
}
