import { z } from "zod";

export const AREAS = [
  "first_impression",
  "clarity",
  "copy",
  "visual_design",
  "trust",
  "conversion",
  "mobile",
  "originality",
] as const;

export const AREA_LABELS: Record<(typeof AREAS)[number], string> = {
  first_impression: "First impression",
  clarity: "Clarity",
  copy: "Copy",
  visual_design: "Visual design",
  trust: "Trust",
  conversion: "Conversion",
  mobile: "Mobile",
  originality: "Originality",
};

const Area = z.enum(AREAS);

/* --------------------------------- free roast --------------------------------- */

export const RoastSchema = z.object({
  hatability: z.number().describe("0-100. How hatable the site is. Higher = worse."),
  vibe_coded: z.number().describe("0-100. How obviously AI-template-generated it looks."),
  verdict: z.string().describe("One savage, quotable line. Max ~110 characters."),
  burns: z
    .array(
      z.object({
        title: z.string().describe("Max 6 words."),
        burn: z.string().describe("1-2 sentences, max ~240 characters, grounded in something visible."),
      }),
    )
    .describe("Exactly 3: the funniest true problems."),
  one_nice_thing: z.string().describe("One genuine compliment, one sentence."),
  issues: z
    .array(
      z.object({
        area: Area,
        title: z.string().describe("Neutral, specific, max 8 words."),
      }),
    )
    .describe("6-14 more real problems, distinct from the burns."),
  vibe_tells: z.array(z.string()).describe("0-5 visual AI-template tells seen in the screenshot, max 6 words each."),
});

export type RoastResult = z.infer<typeof RoastSchema>;

/* -------------------------------- paid report -------------------------------- */

export const ReportSchema = z.object({
  summary: z.string().describe("2-3 short paragraphs: what the site is, the core problem, what fixing it unlocks."),
  scores: z
    .array(
      z.object({
        area: Area,
        score: z.number().describe("0-10, where 10 is excellent."),
        note: z.string().describe("One sentence explaining the score."),
      }),
    )
    .describe("One entry per area, all 8 areas."),
  fixes: z
    .array(
      z.object({
        title: z.string(),
        severity: z.enum(["critical", "major", "minor"]),
        area: Area,
        effort: z.enum(["minutes", "hours", "days"]),
        problem: z.string().describe("What is wrong, pointing at the exact element or copy."),
        why: z.string().describe("Why it costs them users or money."),
        fix: z.string().describe("Exactly what to change. Include replacement copy where relevant."),
      }),
    )
    .describe("8-20 fixes, ordered by priority (impact first, then effort)."),
  quick_wins: z.array(z.string()).describe("The 3 things to do today."),
  copy: z.object({
    headlines: z.array(z.string()).describe("3 rewritten hero headlines."),
    subheadline: z.string(),
    ctas: z.array(z.string()).describe("3 primary button labels."),
    notes: z.string().describe("Why these are better, in 1-2 sentences."),
  }),
  vibe_detox: z
    .array(z.string())
    .describe("3-6 concrete ways to make it look less AI-template-generated."),
  mobile_notes: z.string().describe("What breaks or annoys on mobile. Say so if no mobile screenshot was available."),
  fix_prompt: z
    .string()
    .describe("A ready-to-paste prompt for Lovable / Bolt / v0 / Cursor that applies the top fixes."),
});

export type ReportResult = z.infer<typeof ReportSchema>;

/* --------------------------------- helpers --------------------------------- */

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(Number(n) || 0)));

export function tidyRoast(r: RoastResult): RoastResult {
  return {
    ...r,
    hatability: clamp(r.hatability, 0, 100),
    vibe_coded: clamp(r.vibe_coded, 0, 100),
    burns: r.burns.slice(0, 3),
    issues: r.issues.slice(0, 14),
    vibe_tells: r.vibe_tells.slice(0, 5),
  };
}

export function tidyReport(r: ReportResult): ReportResult {
  const byArea = new Map(r.scores.map((s) => [s.area, { ...s, score: clamp(s.score, 0, 10) }]));
  return {
    ...r,
    scores: AREAS.filter((a) => byArea.has(a)).map((a) => byArea.get(a)!),
    fixes: r.fixes.slice(0, 24),
    quick_wins: r.quick_wins.slice(0, 3),
  };
}

export function hatabilityLabel(score: number): string {
  if (score >= 85) return "Peak hatable";
  if (score >= 70) return "Very hatable";
  if (score >= 50) return "Hatable";
  if (score >= 30) return "Mildly hatable";
  return "Annoyingly lovable";
}

export function vibeLabel(score: number): string {
  if (score >= 85) return "Prompted in one go";
  if (score >= 60) return "Vibe-coded";
  if (score >= 35) return "Vibe-assisted";
  return "Hand-crafted";
}
