import "server-only";
import type { PageSnapshot } from "../capture";
import type { Fingerprints } from "../fingerprints";
import type { ReportResult, RoastResult } from "./schemas";

/*
 * AI_MODE=mock (the default when no ANTHROPIC_API_KEY is set in development).
 * Deterministic, page-aware filler so the whole flow can be clicked through for free.
 */

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function mockRoast(snapshot: PageSnapshot, fp: Fingerprints): Promise<RoastResult> {
  await sleep(1200);
  const host = new URL(snapshot.finalUrl).hostname.replace(/^www\./, "");
  const h1 = snapshot.headings[0] ?? snapshot.title ?? host;
  const tells = fp.items.filter((f) => f.kind !== "seo").length;
  return {
    hatability: Math.min(95, 48 + fp.items.length * 5),
    vibe_coded: Math.min(97, 30 + tells * 12 + (fp.builtWith ? 20 : 0)),
    verdict: `[MOCK] ${host} looks like it was described to an AI over a bad phone line.`,
    burns: [
      {
        title: "The headline commits to nothing",
        burn: `“${h1.slice(0, 80)}” could be the hero of a bank, a dating app, or a candle shop. Visitors shouldn't need a second coffee to guess.`,
      },
      {
        title: "Every button says the same",
        burn: `${snapshot.ctas.length || "Several"} buttons, one idea, zero urgency. If everything is a call to action, nothing is.`,
      },
      {
        title: fp.builtWith ? `${fp.builtWith} called; it wants credit` : "Template energy",
        burn: fp.builtWith
          ? `We found ${fp.builtWith} fingerprints all over this. Ship a custom domain before anyone else notices.`
          : "Three cards, an icon each, a gradient behind them. We've seen this page 4,000 times this week.",
      },
    ],
    one_nice_thing: "It loads, it's legible, and nothing is on fire. That's ahead of a lot of launches.",
    issues: [
      { area: "clarity", title: "No clear answer to “who is this for?”" },
      { area: "trust", title: "No proof anyone uses it" },
      { area: "conversion", title: "Primary CTA buried below the fold" },
      { area: "copy", title: "Feature list instead of outcomes" },
      { area: "visual_design", title: "Low contrast on secondary text" },
      { area: "mobile", title: "Hero likely cramped on small screens" },
      { area: "originality", title: "Interchangeable with every AI starter" },
      { area: "first_impression", title: "Nothing memorable above the fold" },
    ],
    vibe_tells: fp.items.filter((f) => f.kind === "tell").slice(0, 3).map((f) => f.label),
  };
}

export async function mockReport(snapshot: PageSnapshot, roast: RoastResult): Promise<ReportResult> {
  await sleep(4000);
  const host = new URL(snapshot.finalUrl).hostname.replace(/^www\./, "");
  return {
    summary: `[MOCK REPORT] ${host} has a real product hiding behind generic packaging. The page explains features before it explains the outcome, and it gives a first-time visitor no reason to trust it yet.\n\nFix the hero, add proof, and cut the CTA count to one, and you will likely see more people make it past the fold. This is placeholder text: set ANTHROPIC_API_KEY to get the real Opus report.`,
    scores: [
      { area: "first_impression", score: 4, note: "Polite, forgettable." },
      { area: "clarity", score: 3, note: "Takes too long to say what it does." },
      { area: "copy", score: 4, note: "Buzzwords where outcomes should be." },
      { area: "visual_design", score: 5, note: "Clean but generic." },
      { area: "trust", score: 2, note: "No logos, numbers, or faces." },
      { area: "conversion", score: 4, note: "Too many competing buttons." },
      { area: "mobile", score: 5, note: "Probably fine; untested here." },
      { area: "originality", score: 2, note: "Looks like the default template." },
    ],
    fixes: roast.issues.map((issue, i) => ({
      title: issue.title,
      severity: i < 2 ? "critical" : i < 5 ? "major" : "minor",
      area: issue.area,
      effort: i % 3 === 0 ? "minutes" : "hours",
      problem: `Placeholder: ${issue.title.toLowerCase()}.`,
      why: "Placeholder: this costs you sign-ups because visitors hesitate.",
      fix: "Placeholder: the real report tells you exactly what to change, with copy.",
    })),
    quick_wins: ["Rewrite the hero headline as an outcome", "Keep one primary CTA", "Add one piece of proof"],
    copy: {
      headlines: ["Placeholder outcome headline", "Placeholder specific headline", "Placeholder contrast headline"],
      subheadline: "Placeholder subheadline that names the audience and the result.",
      ctas: ["Start free", "See it work", "Try it now"],
      notes: "Placeholder notes.",
    },
    vibe_detox: ["Swap Inter for a typeface with personality", "Drop the purple gradient", "Use a real product screenshot"],
    mobile_notes: "Placeholder: mock mode doesn't analyze mobile.",
    fix_prompt:
      "[MOCK] Update the landing page:\n1. Replace the hero headline with: \"...\"\n2. Keep a single primary button labeled \"Start free\".\n3. Add a row of three customer quotes under the hero.\nKeep all existing functionality and routes.",
  };
}
