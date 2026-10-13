const LINES = [
  "No purple gradient goes unpunished",
  "Your hero section is lying",
  "“Seamless” is not a feature",
  "Buy the domain",
  "Sarah K. is not real",
  "One button. One job.",
  "Who is this for?",
  "We read the whole page so your users don’t have to",
];

export function Ticker() {
  const run = [...LINES, ...LINES];
  return (
    <div className="overflow-hidden border-y-2 border-ink bg-hate py-3 text-ink" aria-hidden="true">
      <div className="marquee">
        {run.map((line, i) => (
          <span key={i} className="flex shrink-0 items-center font-display text-2xl tracking-wide whitespace-nowrap uppercase">
            <span className="px-6">{line}</span>
            <span>✶</span>
          </span>
        ))}
      </div>
    </div>
  );
}
