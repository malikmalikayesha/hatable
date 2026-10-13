"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LoginForm({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const [devLink, setDevLink] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setError(null);
    const res = await fetch("/api/auth/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, next }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string; devLink?: string };
    if (!res.ok) {
      setError(data.error ?? "Couldn’t send the link. Try again.");
      setState("idle");
      return;
    }
    setDevLink(data.devLink ?? null);
    setState("sent");
  }

  if (state === "sent") {
    return (
      <div className="rise border-2 border-paper bg-ink-2 p-6 shadow-[8px_8px_0_var(--hate)]">
        <p className="font-display text-3xl uppercase">Check your inbox</p>
        <p className="mt-3 text-paper/80">
          We sent a login link to <span className="font-bold text-paper">{email}</span>. It works once and expires in
          15 minutes.
        </p>
        {devLink && (
          <p className="mt-5 border-t border-line pt-4 font-mono text-xs text-muted">
            Dev mode, no email provider set:{" "}
            <a href={devLink} className="break-all text-acid underline">
              open the login link
            </a>
          </p>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <label htmlFor="login-email" className="block font-mono text-xs tracking-widest text-muted uppercase">
        Email
      </label>
      <input
        id="login-email"
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@yourstartup.com"
        className="w-full border-2 border-paper bg-ink-2 px-4 py-3 font-mono text-lg text-paper placeholder:text-muted/60 focus:outline-none focus-visible:outline-none"
      />
      <button
        type="submit"
        disabled={state === "sending"}
        className="w-full bg-hate px-6 py-3 font-display text-2xl tracking-wide text-ink uppercase transition-colors hover:bg-paper disabled:opacity-60"
      >
        {state === "sending" ? "Sending…" : "Email me a login link"}
      </button>
      {error && <p className="border-l-4 border-hate bg-ink-2 px-4 py-3 text-sm">{error}</p>}
      <p className="font-mono text-xs text-muted">No passwords. Ever. We have enough things to hate.</p>
    </form>
  );
}

export function ConfirmLogin({ token, next }: { token: string; next: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/auth/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token, next }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string; next?: string };
    if (!res.ok || !data.next) {
      setError(data.error ?? "That didn’t work. Get a fresh link.");
      setBusy(false);
      return;
    }
    window.location.href = data.next;
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={confirm}
        disabled={busy}
        className="w-full bg-hate px-6 py-4 font-display text-2xl tracking-wide text-ink uppercase transition-colors hover:bg-paper disabled:opacity-60"
      >
        {busy ? "Logging in…" : "Log me in"}
      </button>
      {error && (
        <p className="border-l-4 border-hate bg-ink-2 px-4 py-3 text-sm">
          {error}{" "}
          <a href="/login" className="underline">
            Request a new link
          </a>
        </p>
      )}
    </div>
  );
}

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/");
        router.refresh();
      }}
      className="hover:text-paper"
    >
      Log out
    </button>
  );
}
