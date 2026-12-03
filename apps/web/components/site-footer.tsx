import Link from "next/link";
import { BrandLogo } from "./brand-logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-950">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1fr_auto_auto] md:items-start">
        <div>
          <BrandLogo />
          <p className="mt-4 max-w-sm text-sm leading-6 text-slate-500">One API. Multiple Intelligences. A unified gateway for verified AI models.</p>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Product</h2>
          <div className="mt-4 flex flex-col gap-3 text-sm text-slate-500">
            <Link href="/models" className="hover:text-slate-900">Models</Link>
            <Link href="/pricing" className="hover:text-slate-900">Pricing</Link>
            <Link href="/dashboard" className="hover:text-slate-900">Dashboard</Link>
          </div>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Developers</h2>
          <div className="mt-4 flex flex-col gap-3 text-sm text-slate-500">
            <Link href="/docs" className="hover:text-slate-900">Documentation</Link>
            <Link href="/terms" className="hover:text-slate-900">Terms</Link>
            <Link href="/privacy" className="hover:text-slate-900">Privacy</Link>
          </div>
        </div>
      </div>
      <div className="border-t border-slate-200 px-5 py-4 text-xs text-slate-500 sm:px-8">
        <p className="mx-auto max-w-7xl">© {new Date().getFullYear()} Nexora. Model availability reflects verified configuration.</p>
      </div>
    </footer>
  );
}
