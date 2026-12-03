"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Activity, ArrowDownToLine, ArrowRight, ArrowUpFromLine, KeyRound, ShieldCheck, WalletCards } from "lucide-react";
import { useDashboardUser } from "../../components/dashboard-shell";
import { apiRequest, UserUsage } from "../../lib/api";

const idr = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 2 });
const number = new Intl.NumberFormat("id-ID");

export default function DashboardPage() {
  const user = useDashboardUser();
  const [usage, setUsage] = useState<UserUsage | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<UserUsage>("/api/usage/me")
      .then(setUsage)
      .catch((requestError: Error) => setError(requestError.message));
  }, []);

  const metrics = usage?.summary;
  const totalTokens = metrics ? metrics.inputTokens + metrics.outputTokens : 0;

  return (
    <div>
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-400">Overview</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Welcome back, {user?.username}.</h1>
          <p className="mt-2 text-sm text-slate-500">Your developer workspace, usage, and API access in one place.</p>
        </div>
        <p className="text-xs text-slate-500">Usage period: last 30 days</p>
      </div>

      {error && <p role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}

      <section aria-label="Account and usage overview" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Account status</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><ShieldCheck size={18} /></span>
          </div>
          <p className="mt-4 text-xl font-semibold text-ink">{user?.status ?? "Session active"}</p>
          <p className="mt-1 text-xs text-slate-500">{user?.emailVerifiedAt ? "Verified email" : "Authenticated session"}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Requests</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-400"><Activity size={18} /></span>
          </div>
          <p className="mt-4 text-2xl font-semibold text-ink">{usage ? number.format(metrics?.requestCount ?? 0) : "—"}</p>
          <p className="mt-1 text-xs text-slate-500">Recorded in the last 30 days</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Tokens processed</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700"><ArrowUpFromLine size={18} /></span>
          </div>
          <p className="mt-4 text-2xl font-semibold text-ink">{usage ? number.format(totalTokens) : "—"}</p>
          <p className="mt-1 text-xs text-slate-500">Input + output tokens recorded</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Estimated usage cost</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><WalletCards size={18} /></span>
          </div>
          <p className="mt-4 text-xl font-semibold text-ink">{usage ? idr.format(Number(metrics?.costIdr ?? 0)) : "—"}</p>
          <p className="mt-1 text-xs text-slate-500">Recorded estimate; no balance deduction</p>
        </article>
      </section>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.3fr_.7fr]">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="font-semibold text-ink">Recent API activity</h2>
              <p className="mt-1 text-xs text-slate-500">Latest completion usage recorded for your account</p>
            </div>
            <Link href="/dashboard/usage" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-400 hover:text-brand-300">View all <ArrowRight size={14} /></Link>
          </div>
          {!usage ? (
            <div role="status" className="space-y-3 p-5">
              <div className="h-10 animate-pulse rounded-lg bg-slate-50" />
              <div className="h-10 animate-pulse rounded-lg bg-slate-50" />
            </div>
          ) : usage.recent.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-50 text-slate-500"><Activity size={19} /></div>
              <h3 className="mt-3 text-sm font-semibold text-ink">No API activity yet</h3>
              <p className="mt-1 text-xs text-slate-500">Usage appears here after a completion is successfully recorded.</p>
              <Link href="/docs" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-400">Read the API docs <ArrowRight size={13} /></Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {usage.recent.slice(0, 5).map((item) => (
                <li key={item.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-400"><Activity size={16} /></span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{item.modelName}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{item.providerName}{item.apiKeyName ? ` · ${item.apiKeyName}` : ""}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 pl-12 text-xs sm:pl-0">
                    <span className="text-slate-500">{number.format(item.inputTokens + item.outputTokens)} tokens</span>
                    <time className="text-slate-500" dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</time>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-ink">Model usage</h2>
              <p className="mt-1 text-xs text-slate-500">By requests in the last 30 days</p>
            </div>
            <ArrowDownToLine size={17} className="text-slate-500" />
          </div>
          {!usage ? (
            <div role="status" className="mt-5 h-24 animate-pulse rounded-lg bg-slate-50" />
          ) : usage.byModel.length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-xs leading-5 text-slate-500">No model usage is recorded yet.</p>
          ) : (
            <ul className="mt-5 space-y-4">
              {usage.byModel.slice(0, 5).map((model) => {
                const share = metrics?.requestCount ? (model.requestCount / metrics.requestCount) * 100 : 0;
                return (
                  <li key={model.modelId}>
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">{model.modelName}</p>
                        <p className="text-xs text-slate-500">{model.providerName}</p>
                      </div>
                      <span className="shrink-0 text-xs text-slate-500">{number.format(model.requestCount)} req</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-brand-400" style={{ width: `${share}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold text-ink">Build with Nexora</h2>
            <p className="mt-1 text-sm text-slate-500">Manage credentials, explore verified models, and connect your backend.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/api-keys" className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"><KeyRound size={15} /> Manage API keys</Link>
            <Link href="/models" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">Explore models <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
