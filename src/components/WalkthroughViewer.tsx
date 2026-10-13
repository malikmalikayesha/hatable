"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Severity, Walkthrough } from "@/lib/walkthroughs";

const SEVERITY_STYLE: Record<Severity, string> = {
  blocker: "bg-hate text-ink",
  major: "bg-acid text-ink",
  minor: "border border-line text-paper/80",
};

function SeverityTag({ s }: { s: Severity }) {
  return (
    <span className={`shrink-0 px-2 py-0.5 font-mono text-[10px] font-bold tracking-widest uppercase ${SEVERITY_STYLE[s]}`}>
      {s}
    </span>
  );
}

/**
 * Starts the run (if queued) by holding a POST open, and polls for steps so the
 * timeline fills in live. Leaving the page stops the agent.
 */
export function WalkthroughViewer({ initial }: { initial: Walkthrough }) {
  const [w, setW] = useState(initial);
  const [selected, setSelected] = useState<number | null>(null);
  const started = useRef(false);
  const live = w.status === "queued" || w.status === "running";

  useEffect(() => {
    if (started.current || initial.status !== "queued") return;
    started.current = true;
    void fetch(`/api/walkthroughs/${initial.id}/run`, { method: "POST" })
      .then((r) => r.text())
      .catch(() => {});
  }, [initial.id, initial.status]);

  useEffect(() => {
    if (!live) return;
    const t = setInterval(async () => {
      const res = await fetch(`/api/walkthroughs/${w.id}`, { cache: "no-store" });
      if (res.ok) setW((await res.json()) as Walkthrough);
    }, 2500);
    return () => clearInterval(t);
  }, [live, w.id]);

  useEffect(() => {
    if (!live) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [live]);

  const shown = selected ?? [...w.steps].reverse().find((s) => s.shot)?.n ?? null;
  const notes = w.steps.flatMap((s) => s.notes.map((n) => ({ ...n, step: s.n })));

  return (
    <div className="mt-10 space-y-12">
      {w.status === "failed" && (
        <p className="border-l-4 border-hate bg-ink-2 px-5 py-4 text-paper/90">{w.error ?? "The run failed."}</p>
      )}

      {w.result && (
        <section className="border-2 border-hate bg-ink-2 p-6 shadow-[10px_10px_0_var(--hate)] sm:p-10">
          <p className="font-mono text-xs tracking-widest text-hate uppercase">
            {w.result.reached_goal ? "Reached the goal" : "Didn’t make it"} · {w.steps.length - 1} actions
          </p>
          <blockquote className="mt-4 text-3xl leading-snug font-bold sm:text-4xl">“{w.result.verdict}”</blockquote>
          <p className="mt-6 max-w-3xl text-lg leading-relaxed text-paper/85">{w.result.summary}</p>
          <p className="mt-4 font-mono text-xs text-muted">Furthest point: {w.result.furthest_point}</p>
          {w.result.credentials && (
            <p className="mt-4 border-t border-line pt-4 font-mono text-xs text-muted">
              Test account the agent created: <span className="text-paper">{w.result.credentials.email}</span> /{" "}
              <span className="text-paper">{w.result.credentials.password}</span>
            </p>
          )}
        </section>
      )}

      {w.result && w.result.findings.length > 0 && (
        <section>
          <h2 className="font-display text-4xl uppercase">What a real user would hit</h2>
          <ol className="mt-6 space-y-3">
            {w.result.findings.map((f, i) => (
              <li key={i} className="border border-line p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <SeverityTag s={f.severity} />
                  <h3 className="font-bold">{f.title}</h3>
                  <button
                    type="button"
                    onClick={() => setSelected(w.steps.find((s) => s.n >= f.step && s.shot)?.n ?? null)}
                    className="ml-auto font-mono text-[11px] tracking-widest text-muted uppercase hover:text-paper"
                  >
                    Step {f.step} →
                  </button>
                </div>
                <p className="mt-2 text-paper/80">{f.detail}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="lg:sticky lg:top-4 lg:self-start">
          <div className="border-2 border-paper bg-ink-2">
            <div className="flex items-center justify-between border-b-2 border-paper bg-paper px-3 py-2 font-mono text-xs text-ink/70">
              <span>{shown !== null ? `step ${shown}` : "waiting for the browser…"}</span>
              {live && (
                <span className="flex items-center gap-2 font-bold text-hate-deep">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-hate" /> LIVE
                </span>
              )}
            </div>
            {shown !== null ? (
              // eslint-disable-next-line @next/next/no-img-element -- private R2 screenshots via our own route
              <img src={`/api/walkthroughs/${w.id}/shot/${shown}`} alt={`What the agent saw at step ${shown}`} className="block aspect-[16/10] w-full object-cover object-top" />
            ) : (
              <div className="flex aspect-[16/10] items-center justify-center font-mono text-sm text-muted">
                Booting a browser<span className="blink">_</span>
              </div>
            )}
          </div>
          {live && (
            <p className="mt-3 font-mono text-xs text-muted">
              The agent is clicking through right now. Keep this tab open; closing it stops the run (and it won’t count).
            </p>
          )}
        </div>

        <div>
          <h2 className="font-mono text-xs tracking-widest text-muted uppercase">Timeline</h2>
          <ol className="mt-4 space-y-2">
            {w.steps.map((s) => (
              <li key={s.n}>
                <button
                  type="button"
                  onClick={() => s.shot && setSelected(s.n)}
                  className={`w-full border p-3 text-left transition-colors ${shown === s.n ? "border-paper bg-ink-2" : "border-line hover:border-muted"}`}
                >
                  <div className="flex items-baseline gap-3">
                    <span className="w-6 shrink-0 font-display text-xl text-hate">{s.n}</span>
                    <span className="min-w-0 font-bold">{s.action}</span>
                  </div>
                  {s.why && <p className="mt-1 pl-9 text-sm text-paper/70">{s.why}</p>}
                  {s.blocked && <p className="mt-1 pl-9 font-mono text-xs text-hate">{s.blocked}</p>}
                  {s.notes.map((n, i) => (
                    <p key={i} className="mt-2 flex items-start gap-2 pl-9 text-sm">
                      <SeverityTag s={n.severity} />
                      <span className="text-paper/85">{n.title}</span>
                    </p>
                  ))}
                </button>
              </li>
            ))}
            {live && (
              <li className="border border-dashed border-line p-3 font-mono text-sm text-muted">
                thinking<span className="blink">_</span>
              </li>
            )}
          </ol>
          {!w.result && notes.length > 0 && (
            <p className="mt-4 font-mono text-xs text-muted">{notes.length} problems noted so far.</p>
          )}
        </div>
      </section>
    </div>
  );
}

export function StartWalkthrough({ siteId, verified, remaining }: { siteId: string; verified: boolean; remaining: number }) {
  const router = useRouter();
  const [goal, setGoal] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/walkthroughs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ siteId, goal }),
    });
    const data = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
    if (!res.ok || !data.id) {
      setError(data.error ?? "Couldn’t start the walkthrough.");
      setBusy(false);
      return;
    }
    router.push(`/walkthroughs/${data.id}`);
  }

  return (
    <form onSubmit={start} className="space-y-3">
      <label htmlFor="wt-goal" className="block font-mono text-[11px] tracking-widest text-muted uppercase">
        Goal (optional)
      </label>
      <input
        id="wt-goal"
        value={goal}
        onChange={(e) => setGoal(e.target.value)}
        maxLength={300}
        placeholder={verified ? "e.g. Sign up and create your first project" : "e.g. Figure out what it costs and who it’s for"}
        className="w-full border border-line bg-ink px-3 py-2.5 text-paper placeholder:text-muted/50 focus:border-paper focus:outline-none focus-visible:outline-none"
      />
      <button
        type="submit"
        disabled={busy || remaining <= 0}
        className="bg-hate px-6 py-3 font-display text-2xl tracking-wide text-ink uppercase transition-colors hover:bg-paper disabled:opacity-50"
      >
        {busy ? "Briefing the agent…" : "Send in the agent"}
      </button>
      <p className="font-mono text-xs text-muted">
        {remaining} of your walkthroughs left this month ·{" "}
        {verified ? "verified: it can sign up and fill forms" : "unverified: read-only, it won’t submit forms"}
      </p>
      {error && <p className="border-l-4 border-hate pl-3 text-sm">{error}</p>}
    </form>
  );
}
