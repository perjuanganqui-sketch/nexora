"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, Braces, Check, CircleDot, KeyRound, Layers3, Route, ShieldCheck, WalletCards } from "lucide-react";
import { CodeBlock } from "../components/code-block";
import { SiteFooter } from "../components/site-footer";
import { SiteHeader } from "../components/site-header";
import { API_BASE_URL, apiRequest, Model } from "../lib/api";

interface ModelResponse {
  data: Model[];
  total: number;
}

const idr = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 2 });
const apiBase = API_BASE_URL;

const features = [
  { icon: Layers3, title: "Unified API", text: "A consistent completion endpoint for models verified and published in your Nexora catalog." },
  { icon: Route, title: "Explicit model routing", text: "Select a verified model ID. Nexora routes the request through its configured gateway." },
  { icon: WalletCards, title: "Usage visibility", text: "Review recorded token counts and estimated provider costs. Usage records do not deduct a wallet balance." },
  { icon: Braces, title: "Developer experience", text: "A searchable model catalog, copyable examples, and API reference help you integrate with confidence." },
  { icon: KeyRound, title: "Controlled API keys", text: "Create, rotate, and revoke customer keys. Secret values are shown only once." },
  { icon: ShieldCheck, title: "Server-side credentials", text: "Provider credentials stay in server environment configuration and are never exposed to the browser." }
];

const snippets = {
  curl: {
    label: "cURL",
    language: "bash",
    code: `curl ${apiBase}/api/v1/chat/completions \\
  -H "Authorization: Bearer YOUR_NEXORA_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "YOUR_VERIFIED_MODEL_ID",
    "messages": [{ "role": "user", "content": "Hello, Nexora." }]
  }'`
  },
  node: {
    label: "Node.js",
    language: "javascript",
    code: `const response = await fetch("${apiBase}/api/v1/chat/completions", {
  method: "POST",
  headers: {
    Authorization: "Bearer YOUR_NEXORA_API_KEY",
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    model: "YOUR_VERIFIED_MODEL_ID",
    messages: [{ role: "user", content: "Hello, Nexora." }]
  })
});`
  }
};

export default function HomePage() {
  const [models, setModels] = useState<Model[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [snippet, setSnippet] = useState<keyof typeof snippets>("curl");

  useEffect(() => {
    apiRequest<ModelResponse>("/api/models?limit=100")
      .then(({ data, total: count }) => {
        setModels(data);
        setTotal(count);
      })
      .catch((requestError: Error) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  const providers = useMemo(
    () => [...new Map(models.map((model) => [model.provider.slug, model.provider.name])).values()],
    [models]
  );
  const previewModels = models.slice(0, 3);

  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero-grid relative overflow-hidden">
          <div className="nx-glow pointer-events-none absolute -right-36 top-0 h-[34rem] w-[34rem]" />
          <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.02fr_.98fr] lg:items-center lg:py-28">
            <div className="relative z-10 min-w-0">
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-200">
                <CircleDot size={13} className="text-blue-400" /> Unified AI API infrastructure
              </span>
              <h1 className="mt-7 max-w-3xl text-5xl font-semibold leading-[1.04] tracking-[-0.045em] text-ink sm:text-6xl lg:text-[4.35rem]">
                One API.<br /><span className="bg-gradient-to-r from-blue-300 via-blue-500 to-indigo-400 bg-clip-text text-transparent">Multiple Intelligences.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-slate-500 sm:text-lg sm:leading-8">Connect your product to verified AI models through one developer-first gateway. Discover availability and current pricing before you build.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/auth/register" className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3.5 text-sm font-semibold text-white shadow-glow hover:bg-blue-700">
                  Get started <ArrowRight size={16} />
                </Link>
                <Link href="/docs" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100">
                  Read the docs <ArrowUpRight size={15} />
                </Link>
              </div>
              <p className="mt-5 text-xs text-slate-500">Provider and model availability is based on live verified catalog configuration.</p>
            </div>

            <div className="relative mx-auto w-full min-w-0 max-w-[570px]">
              <div className="nx-glow pointer-events-none absolute -inset-8 opacity-80" />
              <div className="nx-panel relative rounded-2xl p-4 shadow-soft sm:rounded-3xl sm:p-5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-400"><Braces size={18} /></span>
                    <div><p className="text-sm font-semibold text-ink">Nexora API</p><p className="mt-0.5 text-xs text-slate-500">Unified completion endpoint</p></div>
                  </div>
                  <span className="flex items-center gap-1.5 text-[11px] text-slate-500"><span className={`h-1.5 w-1.5 rounded-full ${providers.length ? "bg-emerald-500" : "bg-slate-500"}`} />{loading ? "Checking" : providers.length ? "Verified catalog" : "No verified models"}</span>
                </div>
                <div className="mt-4 flex gap-1 border-b border-slate-200" role="tablist" aria-label="Code example language">
                  {(Object.keys(snippets) as Array<keyof typeof snippets>).map((key) => (
                    <button key={key} type="button" role="tab" aria-selected={snippet === key} onClick={() => setSnippet(key)} className={`rounded-t-lg px-3 py-2 text-xs font-medium transition ${snippet === key ? "border-b-2 border-brand-400 text-blue-300" : "text-slate-500 hover:text-slate-900"}`}>
                      {snippets[key].label}
                    </button>
                  ))}
                </div>
                <div role="tabpanel" aria-label={`${snippets[snippet].label} code example`}>
                  <CodeBlock code={snippets[snippet].code} language={snippets[snippet].language} compact />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">Verified providers</p>
                    <p className="mt-1 text-lg font-semibold text-ink">{loading ? "—" : providers.length}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">Available models</p>
                    <p className="mt-1 text-lg font-semibold text-ink">{loading ? "—" : total}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-slate-200 bg-slate-950">
          <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-7 sm:px-8 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Verified provider availability</p>
              <p className="mt-1 text-sm text-slate-500">Only providers with active, verified catalog models appear here.</p>
            </div>
            {loading ? (
              <p role="status" className="text-sm text-slate-500">Loading live provider catalog…</p>
            ) : error ? (
              <p role="alert" className="max-w-md text-sm text-rose-700">Provider catalog could not be loaded: {error}</p>
            ) : providers.length === 0 ? (
              <p className="text-sm text-slate-500">No verified providers are currently configured.</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {providers.map((name) => <li key={name} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700"><Check size={14} className="text-emerald-400" />{name}</li>)}
              </ul>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-400">Live catalog</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Discover models that are ready to use.</h2>
              <p className="mt-3 text-sm leading-6 text-slate-500">Availability and pricing are fetched from the Nexora backend. No sample models or placeholder prices are shown.</p>
            </div>
            <Link href="/models" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-400 hover:text-brand-300">Explore all models <ArrowRight size={15} /></Link>
          </div>
          {loading ? (
            <div role="status" className="mt-8 grid gap-4 md:grid-cols-3">
              {[0, 1, 2].map((item) => <div key={item} className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white" />)}
            </div>
          ) : previewModels.length ? (
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {previewModels.map((model) => {
                const price = model.prices[0];
                return (
                  <article key={model.id} className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-soft">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-brand-400">{model.provider.name}</p>
                        <h3 className="mt-2 truncate text-lg font-semibold text-ink">{model.name}</h3>
                      </div>
                      <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-medium text-emerald-700">Verified</span>
                    </div>
                    <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">{model.description || "No description supplied."}</p>
                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-4">
                      <div><p className="text-[11px] text-slate-500">Input / 1M</p><p className="mt-1 text-sm font-semibold text-ink">{price ? idr.format(Number(price.inputPerMillion)) : "Not listed"}</p></div>
                      <div><p className="text-[11px] text-slate-500">Output / 1M</p><p className="mt-1 text-sm font-semibold text-ink">{price ? idr.format(Number(price.outputPerMillion)) : "Not listed"}</p></div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
              <p className="text-sm font-semibold text-ink">The verified model catalog is empty</p>
              <p className="mt-2 text-sm text-slate-500">Once a provider and model are verified by an administrator, the real catalog preview will appear here.</p>
            </div>
          )}
        </section>

        <section className="border-y border-slate-200 bg-slate-950">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-400">Built for production teams</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Infrastructure that stays clear, controlled, and developer-first.</h2>
            </div>
            <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon: Icon, title, text }) => (
                <article key={title} className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-slate-300">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-400/15 bg-blue-500/10 text-blue-300"><Icon size={19} /></span>
                  <h3 className="mt-4 text-sm font-semibold text-ink">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[.8fr_1.2fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-400">Transparent by design</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Know what is configured before you send a request.</h2>
            <p className="mt-4 text-sm leading-7 text-slate-500">Model availability is verified server-side. The catalog displays the latest recorded input and output prices; the estimator uses those values to calculate an estimate, not a final invoice.</p>
            <Link href="/pricing" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand-400 hover:text-brand-300">Estimate your usage <ArrowRight size={15} /></Link>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            <div className="flex items-start gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-400"><WalletCards size={19} /></span>
              <div>
                <h3 className="font-semibold text-ink">Pricing from live model records</h3>
                <p className="mt-1 text-sm leading-6 text-slate-500">Input and output rates are shown only when the backend returns a verified model with configured pricing.</p>
              </div>
            </div>
            {previewModels[0] ? (
              <div className="mt-5 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
                <div className="sm:col-span-1"><p className="text-xs text-slate-500">Catalog model</p><p className="mt-1 truncate text-sm font-semibold text-ink">{previewModels[0].name}</p></div>
                <div><p className="text-xs text-slate-500">Input / 1M tokens</p><p className="mt-1 text-sm font-semibold text-ink">{previewModels[0].prices[0] ? idr.format(Number(previewModels[0].prices[0].inputPerMillion)) : "Not listed"}</p></div>
                <div><p className="text-xs text-slate-500">Output / 1M tokens</p><p className="mt-1 text-sm font-semibold text-ink">{previewModels[0].prices[0] ? idr.format(Number(previewModels[0].prices[0].outputPerMillion)) : "Not listed"}</p></div>
              </div>
            ) : (
              <p className="mt-5 rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">{loading ? "Loading the current catalog…" : "No real model prices are available to display yet."}</p>
            )}
          </div>
        </section>

        <section className="relative overflow-hidden border-y border-blue-500/20 bg-slate-950">
          <div className="nx-glow pointer-events-none absolute -right-32 -top-32 h-[28rem] w-[28rem]" />
          <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-5 py-14 sm:px-8 sm:py-16 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.17em] text-blue-300">Start building</p>
              <h2 className="mt-3 text-2xl font-semibold text-white sm:text-3xl">Bring your next AI integration into one workspace.</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Create a Nexora account to manage your API keys and explore the currently verified catalog.</p>
            </div>
            <Link href="/auth/register" className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700">Get started <ArrowRight size={15} /></Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
