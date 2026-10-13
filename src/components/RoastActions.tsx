"use client";

import { useState } from "react";

export function UnlockButton({ roastId, price }: { roastId: string; price: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function unlock() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ roastId }),
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || "Checkout failed. Try again.");
      window.location.href = data.url;
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={unlock}
        disabled={busy}
        className="group w-full bg-hate px-6 py-4 font-display text-2xl tracking-wide text-ink uppercase transition-colors hover:bg-paper disabled:opacity-60"
      >
        {busy ? "Opening checkout…" : <>Unlock the full report · {price}</>}
      </button>
      {error && <p className="mt-3 text-sm text-hate">{error}</p>}
    </div>
  );
}

export function ShareBar({ url, text }: { url: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const tweet = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
  const linkedin = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  const btn =
    "flex-1 border-2 border-paper px-4 py-2.5 text-center font-mono text-xs font-bold tracking-widest uppercase transition-colors hover:bg-paper hover:text-ink";
  return (
    <div className="flex flex-wrap gap-2">
      <a href={tweet} target="_blank" rel="noopener noreferrer" className={btn}>
        Post on X
      </a>
      <a href={linkedin} target="_blank" rel="noopener noreferrer" className={btn}>
        LinkedIn
      </a>
      <button type="button" onClick={copy} className={btn}>
        {copied ? "Copied ✓" : "Copy link"}
      </button>
    </div>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }}
      className="no-print bg-hate px-4 py-2 font-mono text-xs font-bold tracking-widest text-ink uppercase transition-colors hover:bg-paper"
    >
      {copied ? "Copied ✓" : label}
    </button>
  );
}
