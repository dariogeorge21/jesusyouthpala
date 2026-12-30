import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page Not Found — Jesus Youth Pala",
  description: "The page you are looking for could not be found.",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="min-h-[100svh] bg-warm-off-white text-on-surface flex flex-col items-center justify-center px-6 py-20">
      <div className="w-full max-w-lg rounded-deck border border-primary/20 bg-soft-white/90 p-8 sm:p-12 text-center shadow-[0_18px_48px_-20px_rgba(111,78,55,0.18)]">
        <span className="font-label text-label-xs uppercase tracking-widest text-on-surface-muted">
          404 · Not Found
        </span>

        <h1 className="mt-4 font-display text-[clamp(2rem,5vw,3rem)] leading-[1.1] tracking-[-0.02em] text-on-surface text-balance">
          This page could not be <em className="italic">found</em>
        </h1>

        <p className="mt-4 font-body text-body-sm text-on-surface-muted leading-relaxed text-pretty">
          The page you requested may have been moved, renamed, or is no longer
          available.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center justify-center rounded-xl bg-primary px-6 font-label text-label-sm uppercase text-on-primary hover:bg-on-secondary transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Back to Home
          </Link>
          <Link
            href="/about"
            className="min-h-[44px] inline-flex items-center justify-center rounded-xl border border-primary/25 bg-warm-off-white px-6 font-label text-label-sm uppercase text-on-surface hover:border-primary/50 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Explore About
          </Link>
        </div>
      </div>
    </main>
  );
}
