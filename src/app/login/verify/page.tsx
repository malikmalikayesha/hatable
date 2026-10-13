import type { Metadata } from "next";
import { safeNext } from "@/lib/auth";
import { SiteFooter, SiteHeader } from "@/components/Logo";
import { ConfirmLogin } from "@/components/LoginForm";

export const metadata: Metadata = { title: "Confirm login", robots: { index: false } };

export default async function VerifyPage({ searchParams }: PageProps<"/login/verify">) {
  const { token, next } = await searchParams;
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-16 sm:px-6">
        <h1 className="font-display text-6xl uppercase">One more click</h1>
        <p className="mt-4 text-paper/75">Confirm it’s you and you’re in.</p>
        <div className="mt-10">
          {typeof token === "string" ? (
            <ConfirmLogin token={token} next={safeNext(typeof next === "string" ? next : null)} />
          ) : (
            <p>
              This link is missing its token.{" "}
              <a href="/login" className="underline">
                Get a new one
              </a>
              .
            </p>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
