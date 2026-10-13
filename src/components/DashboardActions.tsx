"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

async function post<T>(url: string, body?: unknown, method = "POST"): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? "Something broke. Try again.");
  return data;
}

const primary =
  "bg-hate px-5 py-2.5 font-display text-xl tracking-wide text-ink uppercase transition-colors hover:bg-paper disabled:opacity-60";
const secondary =
  "border-2 border-paper px-4 py-2 font-mono text-xs font-bold tracking-widest uppercase transition-colors hover:bg-paper hover:text-ink disabled:opacity-60";

function ErrorLine({ error }: { error: string | null }) {
  return error ? <p className="mt-3 border-l-4 border-hate pl-3 text-sm text-paper/90">{error}</p> : null;
}

export function UpgradeButton({ label }: { label: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        disabled={busy}
        className={`${primary} w-full py-4 text-2xl`}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            const { url } = await post<{ url: string }>("/api/billing/checkout");
            window.location.assign(url);
          } catch (e) {
            setError((e as Error).message);
            setBusy(false);
          }
        }}
      >
        {busy ? "Opening checkout…" : label}
      </button>
      <ErrorLine error={error} />
    </div>
  );
}

export function ManageBillingButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      className="hover:text-paper"
      onClick={async () => {
        setBusy(true);
        try {
          const { url } = await post<{ url: string }>("/api/billing/portal");
          window.location.assign(url);
        } catch {
          setBusy(false);
        }
      }}
    >
      {busy ? "Opening…" : "Manage billing"}
    </button>
  );
}

export function AddSiteForm() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          await post("/api/sites", { url });
          setUrl("");
          router.refresh();
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="add-site" className="sr-only">
          Site URL
        </label>
        <input
          id="add-site"
          required
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="yourstartup.com"
          spellCheck={false}
          className="min-w-0 flex-1 border-2 border-paper bg-ink-2 px-4 py-2.5 font-mono text-paper placeholder:text-muted/60 focus:outline-none focus-visible:outline-none"
        />
        <button type="submit" disabled={busy} className={primary}>
          {busy ? "Roasting…" : "Track + roast"}
        </button>
      </div>
      <ErrorLine error={error} />
    </form>
  );
}

export function ReroastButton({ siteId, compact = false }: { siteId: string; compact?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <span>
      <button
        type="button"
        disabled={busy}
        className={compact ? secondary : primary}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            const { unchanged } = await post<{ unchanged: boolean }>(`/api/sites/${siteId}/reroast`);
            if (unchanged) setError("Nothing changed on the page since the last roast, so the score stands. Ship something.");
            router.refresh();
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Roasting…" : "Re-roast now"}
      </button>
      <ErrorLine error={error} />
    </span>
  );
}

export function AutoReroastToggle({ siteId, initial }: { siteId: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 font-mono text-xs tracking-widest text-muted uppercase">
      <input
        type="checkbox"
        checked={on}
        className="h-4 w-4 accent-[var(--hate)]"
        onChange={async (e) => {
          const next = e.target.checked;
          setOn(next);
          try {
            await post(`/api/sites/${siteId}`, { autoReroast: next }, "PATCH");
          } catch {
            setOn(!next);
          }
        }}
      />
      Weekly re-roast
    </label>
  );
}

export function RemoveSiteButton({ siteId }: { siteId: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className="font-mono text-xs tracking-widest text-muted uppercase hover:text-hate"
      onClick={async () => {
        if (!window.confirm("Stop tracking this site? Its past roasts stay viewable by link.")) return;
        await post(`/api/sites/${siteId}`, undefined, "DELETE").catch(() => {});
        router.push("/dashboard");
        router.refresh();
      }}
    >
      Stop tracking
    </button>
  );
}

export function VerifyButton({ siteId }: { siteId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        disabled={busy}
        className={primary}
        onClick={async () => {
          setBusy(true);
          setMessage(null);
          try {
            const res = await post<{ verified: boolean }>(`/api/sites/${siteId}/verify`);
            if (res.verified) router.refresh();
            else setMessage("Not found yet. DNS can take a few minutes; the meta tag needs to be live on your homepage.");
          } catch (err) {
            setMessage((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Checking…" : "Verify now"}
      </button>
      <ErrorLine error={message} />
    </div>
  );
}

export function CompareForm({ defaultUrl }: { defaultUrl: string }) {
  const router = useRouter();
  const [urls, setUrls] = useState([defaultUrl, "", "", ""]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          const { ids } = await post<{ ids: string[] }>("/api/compare", { urls: urls.filter((u) => u.trim()) });
          router.push(`/compare?r=${ids.join(",")}`);
        } catch (err) {
          setError((err as Error).message);
          setBusy(false);
        }
      }}
      className="space-y-2"
    >
      {urls.map((u, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="w-24 shrink-0 font-mono text-[11px] tracking-widest text-muted uppercase">
            {i === 0 ? "You" : `Rival ${i}`}
          </span>
          <input
            aria-label={i === 0 ? "Your site" : `Competitor ${i}`}
            value={u}
            onChange={(e) => setUrls((prev) => prev.map((p, j) => (j === i ? e.target.value : p)))}
            placeholder={i === 0 ? "yourstartup.com" : i === 1 ? "competitor.com" : "optional"}
            spellCheck={false}
            className="min-w-0 flex-1 border border-line bg-ink-2 px-3 py-2 font-mono text-sm text-paper placeholder:text-muted/50 focus:border-paper focus:outline-none focus-visible:outline-none"
          />
        </div>
      ))}
      <div className="pt-2">
        <button type="submit" disabled={busy} className={primary}>
          {busy ? "Roasting them all…" : "Roast them side by side"}
        </button>
      </div>
      <ErrorLine error={error} />
    </form>
  );
}
