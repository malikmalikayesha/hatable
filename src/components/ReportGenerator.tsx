"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

const STAGES = [
  "Re-opening your site in a fresh browser",
  "Taking a mobile screenshot",
  "Reading every word, slowly",
  "Checking the first-pass roast for mistakes",
  "Ranking what costs you the most users",
  "Rewriting your headline (three ways)",
  "Writing your fix prompt",
  "Double-checking the burns are fair",
];

type Status = "pending_payment" | "paid" | "generating" | "ready" | "failed";

/**
 * Kicks off generation and keeps the request open while Opus writes (1-2 minutes).
 * If another tab already started it, falls back to polling.
 */
export function ReportGenerator({
  token,
  sessionId,
  initialStatus,
  initialError,
}: {
  token: string;
  sessionId: string | null;
  initialStatus: Status;
  initialError: string | null;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>(initialStatus);
  const [error, setError] = useState<string | null>(initialStatus === "failed" ? initialError : null);
  const [elapsed, setElapsed] = useState(0);
  const started = useRef(false);

  const poll = useCallback(async () => {
    for (;;) {
      await new Promise((r) => setTimeout(r, 4000));
      const res = await fetch(`/api/report/${token}`, { cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as { status?: Status; error?: string };
      if (data.status === "ready") return router.refresh();
      if (data.status === "failed") {
        setStatus("failed");
        setError(data.error ?? "Generation failed.");
        return;
      }
    }
  }, [router, token]);

  const generate = useCallback(async () => {
    setStatus("generating");
    setError(null);
    try {
      const res = await fetch(`/api/report/${token}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      if (res.status === 402) {
        setStatus("pending_payment");
        return poll();
      }
      const text = await res.text();
      const last = text.trim().split("\n").filter(Boolean).pop();
      const data = last ? (JSON.parse(last) as { started?: boolean; status?: Status; error?: string }) : {};
      if (data.status === "ready") return router.refresh();
      if (data.status === "failed") {
        setStatus("failed");
        setError(data.error ?? "Generation failed.");
        return;
      }
      return poll();
    } catch {
      return poll();
    }
  }, [poll, router, sessionId, token]);

  useEffect(() => {
    if (started.current || initialStatus === "failed") return;
    started.current = true;
    void generate();
  }, [generate, initialStatus]);

  useEffect(() => {
    if (status !== "generating" && status !== "paid") return;
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [status]);

  const stage = Math.min(STAGES.length - 1, Math.floor(elapsed / 11));

  if (status === "pending_payment") {
    return (
      <Panel title="Waiting for payment to clear">
        <p className="text-paper/80">
          Stripe hasn’t confirmed your payment yet. This page will update on its own; it usually takes a few seconds.
        </p>
      </Panel>
    );
  }

  if (status === "failed") {
    return (
      <Panel title="The reviewer tripped">
        <p className="text-paper/80">{error ?? "Something went wrong while writing your report."}</p>
        <p className="mt-2 text-sm text-muted">You’ve paid already. Retrying won’t charge you again.</p>
        <button
          type="button"
          onClick={() => void generate()}
          className="mt-6 bg-hate px-6 py-3 font-display text-xl tracking-wide text-ink uppercase hover:bg-paper"
        >
          Try again
        </button>
      </Panel>
    );
  }

  return (
    <Panel title="Writing your report">
      <p className="text-paper/80">
        The smart, expensive AI is going through your site properly. This takes a minute or two. Keep this tab open.
      </p>
      <ol className="mt-6 space-y-2 font-mono text-sm">
        {STAGES.map((s, i) => (
          <li key={s} className={`flex gap-3 ${i > stage ? "opacity-30" : ""}`}>
            <span className={i === stage ? "text-hate" : "text-muted"}>{i < stage ? "✓" : i === stage ? "▸" : "·"}</span>
            <span className={i === stage ? "text-paper" : "text-muted"}>
              {s}
              {i === stage && <span className="blink">_</span>}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-6 font-mono text-xs text-muted">
        {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")} elapsed · bookmark this page, it’s your report link
      </p>
    </Panel>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto mt-10 max-w-2xl border-2 border-paper bg-ink-2 p-8 shadow-[10px_10px_0_var(--hate)]">
      <h2 className="font-display text-4xl uppercase">{title}</h2>
      <div className="mt-4">{children}</div>
    </div>
  );
}
