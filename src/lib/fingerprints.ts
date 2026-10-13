import type { PageSnapshot } from "./capture";

/**
 * Cheap, deterministic "vibe-code tells" we can prove from the HTML. They're shown
 * on the roast page as evidence and handed to the model so its jokes stay grounded.
 */
export type Fingerprint = {
  id: string;
  label: string;
  /** "busted" = names the AI builder outright; "tell" = smells generated; "seo" = basics missing */
  kind: "busted" | "tell" | "seo";
};

export type Fingerprints = {
  builtWith: string | null;
  items: Fingerprint[];
};

const BUILDER_HOSTS: [RegExp, string][] = [
  [/\.lovable\.app$|\.lovableproject\.com$/, "Lovable"],
  [/\.bolt\.new$|\.bolt\.host$/, "Bolt"],
  [/\.vusercontent\.net$|\.v0\.app$/, "v0"],
  [/\.replit\.app$|\.repl\.co$/, "Replit"],
  [/\.base44\.app$/, "Base44"],
];

const FREE_HOSTS = /\.(vercel\.app|netlify\.app|pages\.dev|github\.io|onrender\.com|web\.app|firebaseapp\.com|framer\.website|webflow\.io|glitch\.me)$/;

const BUZZWORDS = [
  "seamless",
  "seamlessly",
  "revolutionize",
  "revolutionary",
  "unleash",
  "supercharge",
  "elevate",
  "effortless",
  "effortlessly",
  "cutting-edge",
  "game-changer",
  "game-changing",
  "next-level",
  "empower",
  "streamline",
  "leverage",
  "harness",
  "unlock",
  "transform",
  "ai-powered",
  "world-class",
  "all-in-one",
];

export function detectFingerprints(snapshot: PageSnapshot): Fingerprints {
  const items: Fingerprint[] = [];
  const add = (id: string, label: string, kind: Fingerprint["kind"]) => items.push({ id, label, kind });
  const html = snapshot.html;
  const host = new URL(snapshot.finalUrl).hostname;
  let builtWith: string | null = null;

  for (const [pattern, name] of BUILDER_HOSTS) {
    if (pattern.test(host)) {
      builtWith = name;
      add("builder-host", `Still living on a ${host.split(".").slice(-2).join(".")} subdomain`, "busted");
    }
  }
  if (!builtWith && FREE_HOSTS.test(host)) {
    add("free-host", `No custom domain (${host.split(".").slice(-2).join(".")})`, "tell");
  }

  if (/gptengineer\.js|cdn\.gpteng\.co/i.test(html)) {
    builtWith ??= "Lovable";
    add("gpteng", "Lovable's gptengineer.js script left in", "busted");
  }
  if (/data-lov-id=|lovable-tagger/i.test(html)) {
    builtWith ??= "Lovable";
    add("lov-tags", "Lovable component tags in the DOM", "busted");
  }
  if (/edit with lovable/i.test(snapshot.text)) {
    builtWith ??= "Lovable";
    add("lov-badge", "“Edit with Lovable” badge still on", "busted");
  }
  if (/made (with|in) bolt|bolt\.new/i.test(snapshot.text)) {
    builtWith ??= "Bolt";
    add("bolt-badge", "“Made with Bolt” badge", "busted");
  }
  if (/v0\.dev|v0\.app/i.test(html) && !builtWith) {
    builtWith = "v0";
    add("v0", "v0 fingerprints in the markup", "busted");
  }
  if (snapshot.generator) {
    add("generator", `Generator tag says “${snapshot.generator.slice(0, 40)}”`, "tell");
  }

  const purple = html.match(/\b(?:from|via|to)-(?:purple|violet|indigo|fuchsia|pink)-\d{2,3}\b/g)?.length ?? 0;
  const gradients = html.match(/\bbg-(?:gradient|linear)-to-[a-z]{1,2}\b|linear-gradient\(/g)?.length ?? 0;
  if (purple >= 2) add("purple", `Purple gradient classes ×${purple}`, "tell");
  else if (gradients >= 4) add("gradients", `Gradients ×${gradients}`, "tell");

  if (/family=Inter\b|font-family:\s*["']?Inter\b|__Inter_|\binter-var\b/i.test(html)) {
    add("inter", "Inter. Of course it's Inter.", "tell");
  }
  if (/class="[^"]*\blucide\b/i.test(html)) add("lucide", "Lucide icons", "tell");
  if (/text-muted-foreground|ring-offset-background|data-radix-/i.test(html)) {
    add("shadcn", "shadcn/ui default styling", "tell");
  }
  if (snapshot.headings.some((h) => /\p{Extended_Pictographic}/u.test(h))) {
    add("emoji-headings", "Emoji in the headings", "tell");
  }
  if (/lorem ipsum/i.test(snapshot.text)) add("lorem", "Lorem ipsum. Still there.", "tell");

  const words = snapshot.text.toLowerCase();
  const buzz = BUZZWORDS.map((w) => [w, countWord(words, w)] as const)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);
  const buzzTotal = buzz.reduce((sum, [, n]) => sum + n, 0);
  if (buzzTotal >= 2) {
    const top = buzz
      .slice(0, 3)
      .map(([w, n]) => (n > 1 ? `“${w}” ×${n}` : `“${w}”`))
      .join(", ");
    add("buzzwords", `Buzzwords: ${top}`, "tell");
  }

  const getStarted = (snapshot.text.match(/get started/gi) ?? []).length;
  if (getStarted >= 3) add("get-started", `“Get Started” ×${getStarted}`, "tell");

  const year = new Date().getFullYear();
  const copyright = snapshot.text.match(/©\s*(20\d\d)(?!\s*[-–]\s*20\d\d)/);
  if (copyright && Number(copyright[1]) < year) {
    add("stale-copyright", `Footer still says © ${copyright[1]}`, "tell");
  }

  if (!snapshot.description) add("no-description", "No meta description", "seo");
  if (!snapshot.hasOgImage) add("no-og", "No social preview image", "seo");
  if (!snapshot.hasViewportMeta) add("no-viewport", "No mobile viewport tag", "seo");
  if (!snapshot.headings.some(Boolean)) add("no-headings", "No headings at all", "seo");
  if (/^(vite \+ react|react app|my app|lovable app|untitled)/i.test(snapshot.title) || !snapshot.title) {
    add("default-title", snapshot.title ? `Tab title is “${snapshot.title}”` : "No page title", "seo");
  }

  return { builtWith, items };
}

function countWord(text: string, word: string): number {
  const escaped = word.replace(/[-]/g, "[- ]");
  return text.match(new RegExp(`\\b${escaped}\\b`, "g"))?.length ?? 0;
}
