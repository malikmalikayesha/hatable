"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="border-2 border-paper px-4 py-2 font-mono text-xs font-bold tracking-widest uppercase transition-colors hover:bg-paper hover:text-ink"
    >
      Save as PDF
    </button>
  );
}
