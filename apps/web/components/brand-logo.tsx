import Link from "next/link";

export function BrandLogo({ iconOnly = false }: Readonly<{ iconOnly?: boolean }>) {
  return (
    <Link href="/" aria-label="Nexora home" className="inline-flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-400/25 bg-blue-500/10 shadow-glow">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
          <path d="M6 17V7l12 10V7" stroke="#3B82F6" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {!iconOnly && <span className="text-sm font-bold tracking-[0.18em] text-slate-900">NEXORA</span>}
    </Link>
  );
}
