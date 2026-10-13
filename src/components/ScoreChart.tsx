"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { fmtDate, fmtTime } from "@/lib/format";

export type ScorePoint = { id: string; at: string; score: number; verdict: string };


/** Tiny trend line for a site card. Fixed 0-100 domain so cards compare honestly. */
export function Sparkline({ points, className = "h-10 w-32" }: { points: ScorePoint[]; className?: string }) {
  const W = 128;
  const H = 40;
  const pad = 5;
  if (points.length === 0) return <div className={className} />;
  const x = (i: number) => (points.length === 1 ? W / 2 : pad + (i * (W - pad * 2)) / (points.length - 1));
  const y = (s: number) => pad + ((100 - s) / 100) * (H - pad * 2);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.score).toFixed(1)}`).join(" ");
  const last = points[points.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} aria-hidden="true" preserveAspectRatio="none">
      <line x1={0} x2={W} y1={y(50)} y2={y(50)} stroke="var(--line)" strokeDasharray="2 3" />
      {points.length > 1 && (
        <path d={d} fill="none" stroke="var(--hate)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      )}
      <circle cx={x(points.length - 1)} cy={y(last.score)} r={4} fill="var(--hate)" stroke="var(--ink)" strokeWidth={2} />
    </svg>
  );
}

/** Hatability over time with a crosshair tooltip. Higher is worse, so the axis says so. */
export function ScoreChart({ points }: { points: ScorePoint[] }) {
  const W = 760;
  const H = 260;
  const m = { top: 16, right: 20, bottom: 30, left: 40 };
  const iw = W - m.left - m.right;
  const ih = H - m.top - m.bottom;
  const svgRef = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const titleId = useId();

  const x = (i: number) => m.left + (points.length === 1 ? iw / 2 : (i * iw) / (points.length - 1));
  const y = (s: number) => m.top + ((100 - s) / 100) * ih;
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.score).toFixed(1)}`).join(" ");

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const rect = svgRef.current!.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    let best = 0;
    for (let i = 1; i < points.length; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
    setHover(best);
  }

  const hp = hover === null ? null : points[hover];
  const sameDay = new Set(points.map((p) => fmtDate(p.at))).size < points.length;
  const tickLabel = (p: ScorePoint, i: number) =>
    sameDay && (i === 0 || fmtDate(points[i - 1].at) === fmtDate(p.at)) ? fmtTime(p.at).replace(" UTC", "") : fmtDate(p.at);
  const tickEvery = Math.max(1, Math.ceil(points.length / 6));

  return (
    <figure className="relative">
      <figcaption id={titleId} className="sr-only">
        Hatability score over time, from {points[0]?.score} to {points[points.length - 1]?.score}. Higher is worse.
      </figcaption>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full touch-none"
        role="img"
        aria-labelledby={titleId}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {[0, 25, 50, 75, 100].map((t) => (
          <g key={t}>
            <line x1={m.left} x2={W - m.right} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth={1} />
            <text x={m.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted font-mono text-[11px]">
              {t}
            </text>
          </g>
        ))}
        <text x={W - m.right} y={y(100) - 4} textAnchor="end" className="fill-muted font-mono text-[10px] uppercase">
          ↑ more hatable
        </text>
        {points.map((p, i) =>
          i % tickEvery === 0 || i === points.length - 1 ? (
            <text key={p.id} x={x(i)} y={H - 8} textAnchor="middle" className="fill-muted font-mono text-[11px]">
              {tickLabel(p, i)}
            </text>
          ) : null,
        )}
        {hp && <line x1={x(hover!)} x2={x(hover!)} y1={m.top} y2={m.top + ih} stroke="var(--muted)" strokeDasharray="3 3" />}
        {points.length > 1 && <path d={d} fill="none" stroke="var(--hate)" strokeWidth={2} strokeLinejoin="round" />}
        {points.map((p, i) => (
          <circle
            key={p.id}
            cx={x(i)}
            cy={y(p.score)}
            r={hover === i ? 6 : 4}
            fill="var(--hate)"
            stroke="var(--ink)"
            strokeWidth={2}
          />
        ))}
      </svg>
      {hp && (
        <div
          className="pointer-events-none absolute top-2 z-10 w-64 border-2 border-paper bg-ink-2 p-3 text-sm shadow-[4px_4px_0_var(--hate)]"
          style={{ left: `clamp(0px, calc(${(x(hover!) / W) * 100}% - 8rem), calc(100% - 16rem))` }}
        >
          <p className="font-mono text-[11px] tracking-widest text-muted uppercase">
            {fmtDate(hp.at)}, {fmtTime(hp.at)}
          </p>
          <p className="font-display text-3xl text-paper">
            {hp.score}
            <span className="text-base text-muted">/100</span>
          </p>
          <p className="mt-1 line-clamp-3 text-paper/80">“{hp.verdict}”</p>
        </div>
      )}
      <div className="sr-only">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Hatability</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.id}>
                <td>{fmtDate(p.at)}</td>
                <td>
                  <Link href={`/r/${p.id}`}>{p.score}</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
