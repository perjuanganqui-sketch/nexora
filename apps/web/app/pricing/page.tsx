"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Calculator, CircleHelp, Info } from "lucide-react";
import { SiteFooter } from "../../components/site-footer";
import { SiteHeader } from "../../components/site-header";
import { apiRequest, Model } from "../../lib/api";

const currency = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 2
});

export default function PricingPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [modelId, setModelId] = useState("");
  const [inputTokens, setInputTokens] = useState(1000);
  const [outputTokens, setOutputTokens] = useState(1000);
  const [requests, setRequests] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<{ data: Model[] }>("/api/models?limit=100")
      .then(({ data }) => {
        setModels(data);
        const requestedModel = new URLSearchParams(window.location.search).get("model");
        setModelId(data.find((model) => model.modelId === requestedModel)?.modelId ?? data[0]?.modelId ?? "");
      })
      .catch((requestError: Error) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  const selected = models.find((model) => model.modelId === modelId);
  const price = selected?.prices[0];
  const estimate = useMemo(() => {
    if (!price) return null;
    const inputCost = Number(price.inputPerMillion) * Math.max(inputTokens, 0) / 1_000_000;
    const outputCost = Number(price.outputPerMillion) * Math.max(outputTokens, 0) / 1_000_000;
    return { input: inputCost * requests, output: outputCost * requests, total: (inputCost + outputCost) * requests };
  }, [price, inputTokens, outputTokens, requests]);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto min-h-[70vh] max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-400">Pricing estimator</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-ink sm:text-5xl">Estimate before you send a request.</h1>
          <p className="mt-4 text-sm leading-7 text-slate-500 sm:text-base">Calculations use the latest input and output prices returned for verified models. This is an estimate, not a bill or wallet charge.</p>
        </div>

        {error && <p role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}

        <div className="mt-9 grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            <div className="flex items-start gap-3 border-b border-slate-200 pb-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-400"><Calculator size={19} /></span>
              <div><h2 className="font-semibold text-ink">Request assumptions</h2><p className="mt-1 text-xs text-slate-500">Adjust token volume to fit your workload.</p></div>
            </div>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <span className="mb-2 block text-sm font-medium text-slate-700">Verified model</span>
                <select value={modelId} onChange={(event) => setModelId(event.target.value)} disabled={models.length === 0 || loading} className="w-full rounded-xl border border-slate-200 bg-slate-950 px-3 py-3 text-sm text-slate-700 outline-none focus:border-brand-400 disabled:opacity-60">
                  {models.length === 0 && <option value="">{loading ? "Loading available models…" : "No verified models available"}</option>}
                  {models.map((model) => <option value={model.modelId} key={model.id}>{model.name} — {model.provider.name}</option>)}
                </select>
                {selected && <span className="mt-2 block break-all font-mono text-xs text-slate-500">{selected.modelId}</span>}
              </label>
              <label>
                <span className="mb-2 block text-sm font-medium text-slate-700">Input tokens per request</span>
                <input type="number" min={0} step={1} value={inputTokens} onChange={(event) => setInputTokens(Math.max(0, Number(event.target.value)))} className="w-full rounded-xl border border-slate-200 bg-slate-950 px-3 py-3 text-sm text-slate-900 outline-none focus:border-brand-400" />
              </label>
              <label>
                <span className="mb-2 block text-sm font-medium text-slate-700">Output tokens per request</span>
                <input type="number" min={0} step={1} value={outputTokens} onChange={(event) => setOutputTokens(Math.max(0, Number(event.target.value)))} className="w-full rounded-xl border border-slate-200 bg-slate-950 px-3 py-3 text-sm text-slate-900 outline-none focus:border-brand-400" />
              </label>
              <label className="sm:col-span-2">
                <span className="mb-2 block text-sm font-medium text-slate-700">Number of requests</span>
                <input type="number" min={1} step={1} value={requests} onChange={(event) => setRequests(Math.max(1, Number(event.target.value)))} className="w-full rounded-xl border border-slate-200 bg-slate-950 px-3 py-3 text-sm text-slate-900 outline-none focus:border-brand-400" />
              </label>
            </div>
          </section>

          <section aria-live="polite" className="relative overflow-hidden rounded-2xl border border-blue-500/20 bg-slate-950 p-6 text-white sm:p-7">
            <div className="nx-glow pointer-events-none absolute -right-20 -top-20 h-64 w-64 opacity-60" />
            <div className="relative">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-300"><Calculator size={19} /></span>
                <span className="rounded-full border border-blue-400/20 bg-blue-500/10 px-2.5 py-1 text-[11px] text-blue-200">Estimate only</span>
              </div>
              <h2 className="mt-5 text-lg font-semibold">Estimated request cost</h2>
              {estimate ? (
                <>
                  <div className="mt-5 space-y-3 border-b border-white/10 pb-5 text-sm">
                    <div className="flex justify-between gap-4 text-slate-400"><span>Input tokens</span><span>{currency.format(estimate.input)}</span></div>
                    <div className="flex justify-between gap-4 text-slate-400"><span>Output tokens</span><span>{currency.format(estimate.output)}</span></div>
                    <div className="flex justify-between gap-4 text-slate-400"><span>Requests</span><span>{new Intl.NumberFormat("id-ID").format(requests)}</span></div>
                  </div>
                  <div className="mt-5 flex items-end justify-between gap-3">
                    <span className="text-sm text-slate-400">Total estimate</span>
                    <span className="text-2xl font-bold tracking-tight">{currency.format(estimate.total)}</span>
                  </div>
                  <p className="mt-4 text-xs leading-5 text-slate-500">Based on the latest listed IDR price per million tokens. Provider-specific fees or taxes may not be included.</p>
                </>
              ) : (
                <p className="mt-3 text-sm leading-6 text-slate-400">{loading ? "Loading verified model pricing…" : "The estimator becomes available when a model and its current price are configured."}</p>
              )}
              <Link href="/models" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-blue-300 hover:text-blue-200">Browse model catalog <ArrowRight size={15} /></Link>
            </div>
          </section>
        </div>

        <aside className="mt-5 flex gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <Info size={17} className="mt-0.5 shrink-0 text-brand-400" />
          <p className="text-xs leading-5 text-slate-500"><span className="font-semibold text-slate-700">Important:</span> This calculator does not reserve credits or charge a customer. Billing and wallet deductions are not enabled.</p>
          <CircleHelp className="ml-auto hidden shrink-0 text-slate-500 sm:block" size={16} />
        </aside>
      </main>
      <SiteFooter />
    </>
  );
}
