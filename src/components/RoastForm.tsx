"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";

const LOG_LINES = [
  "booting a browser that has seen things",
  "loading your hero section",
  "squinting at the headline",
  "counting purple gradients",
  "reading the word “seamless” again",
  "checking if the buttons all say “Get Started”",
  "asking who this is actually for",
  "looking for proof that humans use this",
  "consulting the fingerprint database",
  "sharpening the red pen",
  "writing the burns",
  "being nice once, as a treat",
];

export function RoastForm({ size = "lg", autoFocus = false }: { size?: "lg" | "md"; autoFocus?: boolean }) {
  const router = useRouter();
  const inputId = useId();
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/roast", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
      if (!res.ok || !data.id) throw new Error(data.error || "Something broke. Try again.");
      router.push(`/r/${data.id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const big = size === "lg";
  return (
    <>
      <form onSubmit={submit} className="w-full">
        <label htmlFor={inputId} className="sr-only">
          Your app’s URL
        </label>
        <div
          className={`flex w-full flex-col gap-2 border-2 border-paper bg-ink-2 p-2 shadow-[6px_6px_0_var(--hate)] transition-shadow focus-within:border-acid focus-within:shadow-[8px_8px_0_var(--hate)] sm:flex-row`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2 px-2">
            <span className="font-mono text-muted select-none" aria-hidden="true">
              ›
            </span>
            <input
              id={inputId}
              type="text"
              inputMode="url"
              autoComplete="url"
              spellCheck={false}
              autoFocus={autoFocus}
              required
              placeholder="yourstartup.lovable.app"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className={`w-full min-w-0 bg-transparent font-mono text-paper placeholder:text-muted/60 focus:outline-none focus-visible:outline-none ${big ? "py-3 text-lg" : "py-2 text-base"}`}
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className={`group shrink-0 bg-hate font-display tracking-wide text-ink uppercase transition-colors hover:bg-paper disabled:opacity-60 ${big ? "px-7 py-3 text-2xl" : "px-5 py-2 text-xl"}`}
          >
            Roast it <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
          </button>
        </div>
        {error && (
          <p role="alert" className="rise mt-4 border-l-4 border-hate bg-ink-2 px-4 py-3 text-sm text-paper">
            {error}
          </p>
        )}
      </form>
      {busy && <RoastingOverlay url={url} />}
    </>
  );
}

function RoastingOverlay({ url }: { url: string }) {
  const [shown, setShown] = useState(1);
  useEffect(() => {
    const t = setInterval(() => setShown((n) => Math.min(n + 1, LOG_LINES.length)), 1400);
    return () => clearInterval(t);
  }, []);
  const host = url.replace(/^https?:\/\//, "").split("/")[0] || "your app";

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-ink/95 p-4 backdrop-blur-sm"
      role="status"
      aria-live="polite"
    >
      <div className="w-full max-w-xl border-2 border-paper bg-ink-2 shadow-[8px_8px_0_var(--hate)]">
        <div className="flex items-center justify-between border-b border-line px-4 py-2 font-mono text-xs text-muted">
          <span>hatable — roasting</span>
          <span className="truncate pl-4 text-hate">{host}</span>
        </div>
        <ol className="space-y-1.5 p-5 font-mono text-sm">
          {LOG_LINES.slice(0, shown).map((line, i) => (
            <li key={line} className="rise flex gap-3">
              <span className={i === shown - 1 ? "text-hate" : "text-muted"}>{i === shown - 1 ? "▸" : "✓"}</span>
              <span className={i === shown - 1 ? "text-paper" : "text-muted"}>
                {line}
                {i === shown - 1 && <span className="blink">_</span>}
              </span>
            </li>
          ))}
        </ol>
        <p className="border-t border-line px-5 py-3 font-mono text-xs text-muted">
          Usually 10–25 seconds. Brace yourself.
        </p>
      </div>
    </div>
  );
}
