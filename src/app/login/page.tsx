import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser, safeNext } from "@/lib/auth";
import { SiteFooter, SiteHeader } from "@/components/Logo";
import { LoginForm } from "@/components/LoginForm";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  const target = safeNext(typeof next === "string" ? next : null);
  if (await currentUser()) redirect(target);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-16 sm:px-6">
        <h1 className="font-display text-6xl leading-[0.9] uppercase">
          Log in to <span className="text-hate">hate</span> professionally
        </h1>
        <p className="mt-4 text-paper/75">Track your score over time, roast your competitors, and send in the agent.</p>
        <div className="mt-10">
          <LoginForm next={target} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
