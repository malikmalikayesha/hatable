/*
 * The landing page's "how it works": a deliberately generic vibe-coded page,
 * marked up in red pen the way a roast reads it. Shows the product instead of
 * describing it in three cards (which is, after all, tell #5).
 */

const NOTES = [
  ["The purple gradient", "The official flag of “I typed one prompt.”"],
  ["“Revolutionize your workflow”", "Revolutionize what? For whom? By Thursday?"],
  ["Seamlessly empower, unlock", "Three buzzwords, zero information. We count them."],
  ["“Get Started” ×3", "Started on what? None of them say what happens next."],
  ["Three emoji feature cards", "⚡ Fast. 🔒 Secure. ✨ Magic. We’ve met."],
  ["“Sarah K., CEO”", "Of what? Sarah has reviewed 40,000 startups this year."],
  ["© 2024", "Your footer is time-traveling. Your visitors noticed."],
  ["yourstartup.lovable.app", "Buy the domain. It’s twelve dollars."],
] as const;

function Mark({ n, className = "" }: { n: number; className?: string }) {
  return (
    <span
      aria-label={`Note ${n}`}
      className={`absolute z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 border-hate bg-paper font-hand text-lg leading-none font-bold text-hate shadow-sm ${className}`}
    >
      {n}
    </span>
  );
}

export function RedPen() {
  return (
    <div className="grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
      {/* The specimen. Generic on purpose: system font, purple gradient, the works. */}
      <figure className="relative -rotate-[0.6deg] border-2 border-ink bg-white text-[#1f2937] shadow-[8px_8px_0_var(--ink)]" aria-label="A typical vibe-coded landing page, annotated">
        <div className="relative flex items-center gap-2 border-b border-[#e5e7eb] bg-[#f3f4f6] px-3 py-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#d1d5db]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#d1d5db]" />
          <span className="relative ml-2 rounded bg-white px-2 py-0.5 font-sans text-[11px] text-[#6b7280]">
            yourstartup.lovable.app
            <Mark n={8} className="-top-3 -right-8" />
          </span>
        </div>
        <div className="text-[13px]" style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif" }}>
          <nav className="flex items-center justify-between px-5 py-3">
            <span className="font-semibold text-[#7c3aed]">✦ Synergia</span>
            <span className="hidden gap-4 text-[#6b7280] sm:flex">
              <span>Features</span>
              <span>Pricing</span>
              <span>About</span>
            </span>
            <span className="rounded-md bg-[#7c3aed] px-3 py-1.5 text-[12px] font-medium text-white">Get Started</span>
          </nav>

          <div className="relative bg-gradient-to-br from-[#7c3aed] via-[#a855f7] to-[#ec4899] px-6 pt-10 pb-12 text-center text-white">
            <Mark n={1} className="top-3 left-3" />
            <h3 className="relative mx-auto max-w-md text-[26px] leading-tight font-bold tracking-tight">
              <span className="relative">
                Revolutionize your workflow with AI
                <Mark n={2} className="-top-4 -right-6" />
              </span>
            </h3>
            <p className="relative mx-auto mt-3 max-w-sm text-[13px] text-white/85">
              The all-in-one platform that seamlessly empowers teams to unlock their full potential.
              <Mark n={3} className="-right-7 -bottom-2" />
            </p>
            <div className="relative mt-6 flex justify-center gap-2">
              <span className="rounded-md bg-white px-4 py-2 text-[12px] font-semibold text-[#7c3aed]">Get Started</span>
              <span className="rounded-md border border-white/60 px-4 py-2 text-[12px] font-semibold">Get Started Free →</span>
              <Mark n={4} className="-top-4 left-1/2 ml-28" />
            </div>
          </div>

          <div className="relative grid grid-cols-3 gap-2 px-5 py-6">
            <Mark n={5} className="-top-3 right-3" />
            {[
              ["⚡", "Lightning fast"],
              ["🔒", "Secure by default"],
              ["✨", "AI-powered magic"],
            ].map(([icon, label]) => (
              <div key={label} className="rounded-lg border border-[#e5e7eb] p-3 text-center">
                <div className="text-lg">{icon}</div>
                <div className="mt-1 text-[11px] font-semibold">{label}</div>
                <div className="mt-1 text-[10px] text-[#9ca3af]">Lorem ipsum dolor sit amet.</div>
              </div>
            ))}
          </div>

          <div className="relative mx-5 mb-5 rounded-lg bg-[#faf5ff] p-4 text-[12px]">
            <Mark n={6} className="-top-3 -left-2" />
            <p className="italic">“Synergia is a total game changer for our team!”</p>
            <p className="mt-1 text-[11px] text-[#6b7280]">Sarah K., CEO</p>
          </div>

          <footer className="relative border-t border-[#e5e7eb] px-5 py-3 text-[10px] text-[#9ca3af]">
            © 2024 Synergia. All rights reserved.
            <Mark n={7} className="-top-3 left-40" />
          </footer>
        </div>
      </figure>

      <div>
        <ol className="space-y-0 border-t-2 border-ink">
          {NOTES.map(([title, quip], i) => (
            <li key={title} className="flex gap-4 border-b border-ink/15 py-3">
              <span className="w-6 shrink-0 font-hand text-2xl leading-none font-bold text-hate-deep">{i + 1}</span>
              <p className="text-[15px] leading-snug">
                <span className="font-bold">{title}.</span> <span className="text-ink/70">{quip}</span>
              </p>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-[15px] leading-relaxed text-ink/75">
          The scanner finds the ones it can prove from your HTML: builder scripts, gradient classes, buzzword counts,
          default fonts, a stale footer. Then Claude looks at the screenshot like a visitor would and finds the rest.
        </p>
      </div>
    </div>
  );
}
