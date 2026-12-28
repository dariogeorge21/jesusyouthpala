import Image from "next/image";
import Link from "next/link";

export function AuthLogoNavbar() {
  return (
    <div className="w-full flex items-center justify-center">
      <nav
        aria-label="Auth Navigation"
        className="inline-flex items-center gap-4 rounded-full border border-primary/20 bg-soft-white/80 backdrop-blur-md px-4 py-2 shadow-[0_6px_18px_-8px_rgba(111,78,55,0.18)]"
      >
        <Link
          href="/"
          className="cms-btn-press font-label text-label-xs uppercase text-on-surface-muted hover:text-on-surface transition-colors"
        >
          ← Back to Site
        </Link>
        <span className="h-4 w-px bg-primary/20" aria-hidden="true" />
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-full"
        >
          <span className="font-label text-label-xs uppercase text-on-surface">
            Jesus Youth Pala
          </span>
          <Image
            src="/jyLogo.png"
            alt="Jesus Youth Pala Logo"
            width={28}
            height={28}
            className="w-7 h-7 object-contain rounded-full"
          />
        </Link>
      </nav>
    </div>
  );
}
