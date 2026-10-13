import Link from "next/link";
import { currentUser } from "@/lib/auth";

export function BrokenHeart({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M32 55C12 41 6 31 6 22C6 14 12 9 19.5 9C25 9 29 12 32 16C35 12 39 9 44.5 9C52 9 58 14 58 22C58 31 52 41 32 55Z"
        fill="var(--hate)"
      />
      <polyline
        points="32,15 26.5,25 35,31.5 28.5,41 32,50"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="4.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-2" aria-label="Hatable home">
      <BrokenHeart className="h-7 w-7 transition-transform group-hover:-rotate-12" />
      <span className="font-display text-2xl tracking-wide uppercase">hatable</span>
    </Link>
  );
}

export function SiteHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="no-print relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
      <Logo />
      <nav className="flex items-center gap-5 font-mono text-xs tracking-wider text-muted uppercase">
        {children && <span className="hidden items-center gap-5 sm:flex">{children}</span>}
        <AccountLink />
      </nav>
    </header>
  );
}

async function AccountLink() {
  const user = await currentUser();
  return user ? (
    <Link href="/dashboard" className="border border-line px-3 py-1.5 text-paper hover:border-paper">
      Dashboard{user.plan === "pro" && <span className="ml-2 text-hate">Pro</span>}
    </Link>
  ) : (
    <Link href="/login" className="border border-line px-3 py-1.5 text-paper hover:border-paper">
      Log in
    </Link>
  );
}

export function SiteFooter() {
  return (
    <footer className="no-print mt-auto border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 font-mono text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="flex items-center gap-2">
          <BrokenHeart className="h-4 w-4" /> hatable · built with spite and, ironically, AI
        </p>
        <p>Not affiliated with Lovable, Bolt, v0, or anyone with feelings.</p>
      </div>
    </footer>
  );
}
