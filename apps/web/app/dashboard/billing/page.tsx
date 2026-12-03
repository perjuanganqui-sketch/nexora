import Link from "next/link";
import { ArrowRight, CreditCard, ShieldAlert } from "lucide-react";

export default function BillingPage() {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-400">Billing & credits</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Billing overview</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Billing and wallet features are not enabled yet. No balance or payment history is available to display.</p>

      <section className="mt-7 max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-400"><CreditCard size={20} /></div>
        <h2 className="mt-5 text-lg font-semibold text-ink">Billing is not active</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">Usage logs may contain token and provider-cost estimates, but Nexora has not enabled wallet deductions, credits, deposits, or customer invoices. No payment activity will be fabricated here.</p>
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex gap-3">
            <ShieldAlert className="mt-0.5 shrink-0 text-amber-700" size={18} />
            <p className="text-sm leading-6 text-amber-900">Do not treat recorded usage estimates as a payable invoice or a wallet balance.</p>
          </div>
        </div>
        <Link href="/dashboard/usage" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-400 hover:text-brand-300">Review usage estimates <ArrowRight size={15} /></Link>
      </section>
    </div>
  );
}
