"use client";

import Link from "next/link";

const SAFE_DIGEST_REGEX = /^[a-zA-Z0-9_-]{1,32}$/;

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // Never expose error.message, error.stack, or internal details to users.
  const safeRef =
    typeof error?.digest === "string" && SAFE_DIGEST_REGEX.test(error.digest)
      ? error.digest
      : null;

  return (
    <main
      role="alert"
      className="min-h-[100svh] bg-warm-off-white text-on-surface flex flex-col items-center justify-center px-6 py-20"
    >
      <div className="w-full max-w-lg rounded-deck border border-primary/20 bg-soft-white/90 p-8 sm:p-12 text-center shadow-[0_18px_48px_-20px_rgba(111,78,55,0.18)]">
        <span className="font-label text-label-xs uppercase tracking-widest text-on-surface-muted">
          Something Went Wrong
        </span>

        <h1 className="mt-4 font-display text-[clamp(2rem,5vw,2.75rem)] leading-[1.1] tracking-[-0.02em] text-on-surface text-balance">
          We hit an <em className="italic">unexpected</em> error
        </h1>

        <p className="mt-4 font-body text-body-sm text-on-surface-muted leading-relaxed text-pretty">
          We could not complete your request right now. Please try again, or
          return to the homepage.
        </p>

        {safeRef && (
          <p className="mt-4 font-meta text-[11px] text-on-surface-muted/80 tabular-nums">
            Reference: {safeRef}
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="min-h-[44px] inline-flex items-center justify-center rounded-xl bg-primary px-6 font-label text-label-sm uppercase text-on-primary hover:bg-on-secondary transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center justify-center rounded-xl border border-primary/25 bg-warm-off-white px-6 font-label text-label-sm uppercase text-on-surface hover:border-primary/50 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
