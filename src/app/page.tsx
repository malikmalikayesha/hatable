import { SiteFooter, SiteHeader } from "@/components/Logo";
import { RedPen } from "@/components/RedPen";
import { RoastForm } from "@/components/RoastForm";
import { Ticker } from "@/components/Ticker";

export default function Home() {
  return (
    <>
      <SiteHeader>
        <a href="#how" className="hover:text-paper">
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
            <h1 className="font-display text-[clamp(4rem,13vw,9.5rem)] leading-[0.86] tracking-tight uppercase">
              <span className="strike text-paper/90">Lovable?</span>
              <br />
              <span className="text-hate">Hatable.</span>
            </h1>
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-paper/80">
              Built it with Lovable, Bolt, v0 or Cursor? Paste the link. We open it in a real browser, read every
              word, check the code for what the builder left behind, and tell you why people leave. It stings.
            </p>
            <div className="mt-9 max-w-2xl">
              <RoastForm autoFocus />
              <p className="mt-4 font-mono text-xs tracking-wide text-muted">
                Free, no sign-up. Three roasts a day.
              </p>
            </div>
          </div>

          <ExampleCard />
        </section>

        <Ticker />

        {/* How it works: show, don't tell */}
        <section id="how" className="scroll-mt-4 border-b border-line bg-paper text-ink">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
            <h2 className="max-w-3xl font-display text-5xl leading-[0.95] uppercase sm:text-6xl">
              This is how we read your homepage.
            </h2>
            <p className="mt-4 max-w-2xl text-lg text-ink/70">
              A made-up startup, built the way most AI-built apps are. Every red circle is something we’d roast.
            </p>
            <div className="mt-12">
              <RedPen />
            </div>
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

        <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <dl className="border-t border-line">
            {[
              ["Is this mean?", "Yes. But every burn points at something real on your page, and the fix is one click away."],
              ["What do you keep?", "The screenshot and the roast, so your share link works. No account needed, no tracking pixels."],
              ["Will you roast the builders’ own sites?", "We roast anything public. Paste it and find out."],
            ].map(([q, a]) => (
              <div key={q} className="grid gap-2 border-b border-line py-6 md:grid-cols-[18rem_1fr] md:gap-8">
                <dt className="font-display text-2xl tracking-wide uppercase">{q}</dt>
                <dd className="text-lg leading-relaxed text-paper/75">{a}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-20 max-w-2xl">
            <p className="font-display text-5xl leading-none uppercase sm:text-6xl">Go on. Paste it.</p>
            <div className="mt-8">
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
