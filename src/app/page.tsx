import { BrokenHeart, SiteFooter, SiteHeader } from "@/components/Logo";
import { RoastForm } from "@/components/RoastForm";
import { Ticker } from "@/components/Ticker";

const TELLS = [
  ["The purple gradient", "The official flag of “I typed one prompt.”"],
  ["“Revolutionize your workflow”", "Revolutionize what, exactly? For whom? Why?"],
  ["Three emoji feature cards", "⚡ Fast. 🔒 Secure. ✨ Magic. We've met."],
  ["Inter, everywhere", "A perfectly fine font. On every site. Ever."],
  ["“Get Started” ×5", "Started what? Where does it go? Does it know?"],
  ["A free subdomain", "yourstartup.lovable.app. Buy the domain. It's $12."],
  ["Testimonials from “Sarah K.”", "Sarah has reviewed 40,000 startups this year."],
  ["© 2024 in the footer", "Your footer is time-traveling. Your users aren't."],
] as const;

const STEPS = [
  ["01", "Paste your URL", "Your landing page, your app, your shame. Anything public."],
  [
    "02",
    "We judge",
    "A real browser renders it. We screenshot it, read every word, and scan the code for vibe-coding fingerprints.",
  ],
  [
    "03",
    "You cry, then fix",
    "Get a Hatability Score, a Vibe-Coded Score, three burns, and the receipts. The $9 report tells you exactly how to fix it.",
  ],
] as const;

export default function Home() {
  return (
    <>
      <SiteHeader>
        <a href="#how" className="hidden hover:text-paper sm:inline">
          How it works
        </a>
        <a href="#pricing" className="hover:text-paper">
          Pricing
        </a>
      </SiteHeader>

      <main className="flex-1">
        {/* Hero */}
        <section id="top" className="relative mx-auto grid max-w-6xl gap-12 px-4 pt-10 pb-20 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:pt-16">
          <div>
            <p className="mb-6 inline-flex items-center gap-2 border border-line px-3 py-1 font-mono text-xs tracking-widest text-muted uppercase">
              <span className="h-2 w-2 animate-pulse rounded-full bg-hate" /> The roast engine for AI-built apps
            </p>
            <h1 className="font-display text-[clamp(4rem,13vw,9.5rem)] leading-[0.86] tracking-tight uppercase">
              <span className="strike text-paper/90">Lovable?</span>
              <br />
              <span className="text-hate">Hatable.</span>
            </h1>
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-paper/80">
              Paste your vibe-coded app. We screenshot it, read every word, sniff out the template, and tell you
              exactly why people bounce. <span className="bg-acid px-1 font-semibold text-ink [box-decoration-break:clone]">Brutally. Specifically. Free.</span>
            </p>
            <div className="mt-9 max-w-2xl">
              <RoastForm autoFocus />
              <p className="mt-4 font-mono text-xs tracking-wide text-muted">
                Free · No signup · 3 roasts a day · Your feelings are not stored
              </p>
            </div>
          </div>

          <ExampleCard />
        </section>

        <Ticker />

        {/* How it works */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-8 px-4 py-24 sm:px-6">
          <h2 className="font-display text-5xl uppercase sm:text-6xl">How it works</h2>
          <div className="mt-12 grid gap-px border border-line bg-line sm:grid-cols-3">
            {STEPS.map(([n, title, body]) => (
              <div key={n} className="bg-ink p-7">
                <p className="font-display text-6xl text-hate">{n}</p>
                <h3 className="mt-4 font-display text-2xl tracking-wide uppercase">{title}</h3>
                <p className="mt-3 leading-relaxed text-paper/70">{body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* The tells */}
        <section className="border-y border-line bg-paper text-ink">
          <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
            <p className="font-mono text-xs tracking-widest text-hate-deep uppercase">Field guide</p>
            <h2 className="mt-3 max-w-3xl font-display text-5xl leading-[0.95] uppercase sm:text-6xl">
              We know what a vibe-coded app looks like.
            </h2>
            <p className="mt-5 max-w-2xl text-lg text-ink/70">
              Our scanner reads your HTML for the tells: builder fingerprints, gradient classes, buzzword density,
              default fonts. Then the AI looks at what a human would see.
            </p>
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {TELLS.map(([tell, quip], i) => (
                <li
                  key={tell}
                  className="group border-2 border-ink bg-paper p-5 transition-transform hover:-translate-y-1 hover:shadow-[5px_5px_0_var(--ink)]"
                >
                  <p className="font-mono text-xs text-ink/50">TELL #{String(i + 1).padStart(2, "0")}</p>
                  <h3 className="mt-2 text-lg leading-snug font-bold">{tell}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink/70">{quip}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mx-auto max-w-6xl scroll-mt-8 px-4 py-24 sm:px-6">
          <h2 className="font-display text-5xl uppercase sm:text-6xl">Pricing</h2>
          <p className="mt-4 max-w-xl text-paper/70">The roast is free. The fix costs less than the domain you haven’t bought yet.</p>
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            <PriceCard
              name="The Roast"
              price="$0"
              blurb="For finding out."
              items={[
                "Hatability Score",
                "Vibe-Coded Score",
                "Three specific, painful burns",
                "The fingerprints we caught",
                "A share card for your shame",
              ]}
            />
            <PriceCard
              featured
              name="The Full Report"
              price="$9"
              blurb="One-time, per page. For actually fixing it."
              items={[
                "Every issue, ranked by impact",
                "Rewritten headline, subheadline, and buttons",
                "Mobile teardown",
                "Vibe detox: stop looking AI-generated",
                "A copy-paste fix prompt for Lovable, Bolt, v0, or Cursor",
              ]}
            />
            <PriceCard
              name="Pro"
              price="$19"
              per="/mo"
              blurb="For founders who keep shipping."
              href="/login?next=/dashboard"
              cta="Go Pro"
              items={[
                "Unlimited roasts (fair use)",
                "Score history for up to 10 sites",
                "Weekly auto re-roasts",
                "Roast 3 competitors side by side",
                "10 agent walkthroughs a month: an AI clicks through your app like a real user",
              ]}
            />
          </div>
        </section>

        {/* FAQ-ish */}
        <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <div className="grid gap-px border border-line bg-line md:grid-cols-3">
            {[
              ["Is this mean?", "Yes. But every burn points at something real on your page, and the fix is one click away."],
              ["What do you keep?", "The screenshot and the roast, so your share link works. No account, no tracking pixels."],
              ["Will you roast Lovable?", "We roast anything public. Paste it and find out."],
            ].map(([q, a]) => (
              <div key={q} className="bg-ink p-7">
                <h3 className="font-display text-2xl tracking-wide uppercase">{q}</h3>
                <p className="mt-3 leading-relaxed text-paper/70">{a}</p>
              </div>
            ))}
          </div>
          <div className="mt-16 flex flex-col items-center text-center">
            <BrokenHeart className="h-14 w-14" />
            <p className="mt-6 font-display text-4xl uppercase sm:text-5xl">Go on. Get roasted.</p>
            <div className="mt-8 w-full max-w-2xl">
              <RoastForm size="md" />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}

function ExampleCard() {
  return (
    <div className="relative mx-auto w-full max-w-md lg:mx-0" aria-label="Example roast">
      <div className="absolute -top-3 left-4 z-10 bg-acid px-2 py-0.5 font-mono text-[11px] font-bold tracking-widest text-ink uppercase">
        Example roast
      </div>
      <div className="relative rotate-1 border-2 border-paper bg-paper p-6 text-ink shadow-[10px_10px_0_var(--hate)]">
        <p className="font-mono text-xs text-ink/60">yourstartup.lovable.app</p>
        <div className="mt-4 flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] tracking-widest text-ink/60 uppercase">Hatability</p>
            <p className="font-display text-8xl leading-none">
              78<span className="text-3xl text-ink/40">/100</span>
            </p>
          </div>
          <div className="stamp stamp-in mt-2 px-3 py-1 font-display text-2xl tracking-wider text-hate-deep uppercase">
            Very hatable
          </div>
        </div>
        <p className="mt-5 text-xl leading-snug font-bold">
          “A purple gradient wearing a trench coat, pretending to be a startup.”
        </p>
        <ol className="mt-5 space-y-3 border-t-2 border-dashed border-ink/20 pt-4 text-sm">
          <li>
            <span className="font-bold text-hate-deep">01 · </span>“Revolutionize your workflow” is doing a lot of work for a
            to-do list.
          </li>
          <li>
            <span className="font-bold text-hate-deep">02 · </span>Five buttons say “Get Started.” None say what happens next.
          </li>
          <li>
            <span className="font-bold text-hate-deep">03 · </span>Your testimonials are from Sarah K., Mike R., and the
            concept of trust.
          </li>
        </ol>
        <div className="mt-5 flex items-center justify-between font-mono text-[11px] text-ink/60">
          <span>VIBE-CODED: 94%</span>
          <span>🔒 11 more issues</span>
        </div>
      </div>
    </div>
  );
}

function PriceCard({
  name,
  price,
  per,
  blurb,
  items,
  featured = false,
  href = "#top",
  cta,
}: {
  name: string;
  price: string;
  per?: string;
  blurb: string;
  items: string[];
  featured?: boolean;
  href?: string;
  cta?: string;
}) {
  return (
    <div
      className={`relative flex flex-col border-2 p-8 ${featured ? "border-hate bg-ink-2 shadow-[8px_8px_0_var(--hate)]" : "border-line"}`}
    >
      {featured && (
        <span className="absolute -top-3 right-6 bg-hate px-2 py-0.5 font-mono text-[11px] font-bold tracking-widest text-ink uppercase">
          Actually useful
        </span>
      )}
      <h3 className="font-display text-3xl tracking-wide uppercase">{name}</h3>
      <p className="mt-1 text-sm text-muted">{blurb}</p>
      <p className="mt-6 font-display text-7xl">
        {price}
        {per && <span className="text-3xl text-muted">{per}</span>}
      </p>
      <ul className="mt-6 mb-8 space-y-3">
        {items.map((item) => (
          <li key={item} className="flex gap-3 text-paper/85">
            <span className={featured ? "text-hate" : "text-muted"}>✕</span>
            {item}
          </li>
        ))}
      </ul>
      <a
        href={href}
        className={`mt-auto block py-3 text-center font-display text-xl tracking-wide uppercase transition-colors ${featured ? "bg-hate text-ink hover:bg-paper" : "border-2 border-paper hover:bg-paper hover:text-ink"}`}
      >
        {cta ?? (featured ? "Roast first, then unlock" : "Roast my app")}
      </a>
    </div>
  );
}
