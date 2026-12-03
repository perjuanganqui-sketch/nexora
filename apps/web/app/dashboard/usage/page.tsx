"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Activity, ArrowRight, Clock3, Coins, Hash, RefreshCw } from "lucide-react";
import { apiRequest, UserUsage } from "../../../lib/api";

const idr = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 2 });
const number = new Intl.NumberFormat("id-ID");

export default function UsagePage() {
  const [usage, setUsage] = useState<UserUsage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadUsage() {
    setLoading(true);
    setError("");
    try {
      setUsage(await apiRequest<UserUsage>("/api/usage/me"));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to load usage data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadUsage(); }, []);

  return (
    <div>
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-400">Usage & analytics</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Usage overview</h1>
          <p className="mt-2 text-sm text-slate-500">Actual requests recorded for your account over the last 30 days.</p>
        </div>
        <button type="button" onClick={() => void loadUsage()} disabled={loading} className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50 sm:self-auto">
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {error && <p role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}

      <section aria-label="Usage totals" className="mt-7 grid gap-4 sm:grid-cols-3">
        {[
          { label: "Requests", value: usage ? number.format(usage.summary.requestCount) : "—", icon: Activity },
          { label: "Tokens", value: usage ? number.format(usage.summary.inputTokens + usage.summary.outputTokens) : "—", icon: Hash },
          { label: "Estimated cost", value: usage ? idr.format(Number(usage.summary.costIdr)) : "—", icon: Coins }
        ].map(({ label, value, icon: Icon }) => (
          <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">{label}</p>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-400"><Icon size={17} /></span>
            </div>
            <p className="mt-4 text-2xl font-semibold text-ink">{loading ? <span className="inline-block h-7 w-24 animate-pulse rounded bg-slate-100" /> : value}</p>
          </article>
        ))}
      </section>

      <div className="mt-6 grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="font-semibold text-ink">Usage by model</h2>
          <p className="mt-1 text-xs text-slate-500">Request counts and token volume from recorded completions</p>
          {loading ? (
            <div role="status" className="mt-5 h-24 animate-pulse rounded-lg bg-slate-50" />
          ) : !usage?.byModel.length ? (
            <div className="mt-5 rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center">
              <Activity className="mx-auto text-slate-500" size={20} />
              <p className="mt-3 text-sm font-medium text-ink">No model usage yet</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">This breakdown will be populated from successful completions.</p>
            </div>
          ) : (
            <ul className="mt-5 space-y-5">
              {usage.byModel.map((model) => {
                const maxTokens = Math.max(...usage.byModel.map((item) => item.inputTokens + item.outputTokens), 1);
                const tokens = model.inputTokens + model.outputTokens;
                return (
                  <li key={model.modelId}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{model.modelName}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{model.providerName}</p>
                      </div>
                      <span className="shrink-0 text-xs text-slate-500">{number.format(model.requestCount)} req</span>
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-brand-400" style={{ width: `${(tokens / maxTokens) * 100}%` }} />
                      </div>
                      <span className="w-20 text-right text-xs text-slate-500">{number.format(tokens)} tokens</span>
                    </div>
                    <p className="mt-2 text-xs text-slate-500">Estimated cost: {idr.format(Number(model.costIdr))}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-semibold text-ink">Recent activity</h2>
            <p className="mt-1 text-xs text-slate-500">The latest usage records from your API keys</p>
          </div>
          {loading ? (
            <div role="status" className="space-y-3 p-5">
              <div className="h-12 animate-pulse rounded-lg bg-slate-50" />
              <div className="h-12 animate-pulse rounded-lg bg-slate-50" />
            </div>
          ) : !usage?.recent.length ? (
            <div className="px-5 py-10 text-center">
              <Clock3 className="mx-auto text-slate-500" size={20} />
              <p className="mt-3 text-sm font-semibold text-ink">Nothing to show yet</p>
              <p className="mt-1 text-xs text-slate-500">Only recorded completion usage appears here.</p>
              <Link href="/docs" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-400">Open API docs <ArrowRight size={13} /></Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {usage.recent.map((item) => (
                <li key={item.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{item.modelName}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">{item.providerName}{item.apiKeyName ? ` · ${item.apiKeyName}` : ""}</p>
                    <time className="mt-1 block text-xs text-slate-500" dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</time>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-xs sm:text-right">
                    <div><p className="text-slate-500">Input</p><p className="mt-1 font-medium text-slate-700">{number.format(item.inputTokens)}</p></div>
                    <div><p className="text-slate-500">Output</p><p className="mt-1 font-medium text-slate-700">{number.format(item.outputTokens)}</p></div>
                    <div><p className="text-slate-500">Est. cost</p><p className="mt-1 font-medium text-slate-700">{idr.format(Number(item.costIdr))}</p></div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <p className="mt-4 text-xs leading-5 text-slate-500">Cost values are provider usage estimates recorded for analytics. Nexora does not deduct wallet balances from these records.</p>
    </div>
  );
}
