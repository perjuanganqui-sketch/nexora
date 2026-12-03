"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowRight, Check, ChevronDown, Cpu, Search, X } from "lucide-react";
import { CodeBlock } from "../../components/code-block";
import { SiteFooter } from "../../components/site-footer";
import { SiteHeader } from "../../components/site-header";
import { API_BASE_URL, apiRequest, Model } from "../../lib/api";

interface ModelResponse {
  data: Model[];
  page: number;
  limit: number;
  total: number;
}

const idr = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 2
});

export default function ModelsPage() {
  const [query, setQuery] = useState("");
  const [provider, setProvider] = useState("");
  const [category, setCategory] = useState("");
  const [models, setModels] = useState<Model[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextPage, setNextPage] = useState(2);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Model | null>(null);

  useEffect(() => {
    let active = true;
    apiRequest<ModelResponse>("/api/models?limit=100")
      .then((response) => {
        if (!active) return;
        setModels(response.data);
        setTotal(response.total);
      })
      .catch((requestError: Error) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  async function loadMore() {
    setLoadingMore(true);
    setError("");
    try {
      const response = await apiRequest<ModelResponse>(`/api/models?page=${nextPage}&limit=100`);
      setModels((current) => [...current, ...response.data]);
      setNextPage(response.page + 1);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to load more models.");
    } finally {
      setLoadingMore(false);
    }
  }

  const providers = useMemo(
    () => [...new Map(models.map((model) => [model.provider.slug, model.provider.name])).entries()],
    [models]
  );
  const categories = useMemo(
    () => [...new Set(models.map((model) => model.category).filter((value): value is string => Boolean(value)))].sort(),
    [models]
  );
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return models.filter((model) => {
      const matchesQuery = !term || [model.name, model.modelId, model.description ?? "", model.provider.name]
        .some((value) => value.toLowerCase().includes(term));
      return matchesQuery && (!provider || model.provider.slug === provider) && (!category || model.category === category);
    });
  }, [models, query, provider, category]);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto min-h-[70vh] max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-400">Model catalog</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-ink sm:text-5xl">Find the right model for your workload.</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-500 sm:text-base">Browse models that are configured, verified, and currently available through the Nexora gateway. Pricing reflects the latest active database record.</p>
          </div>
          <div className="flex w-fit items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-400"><Cpu size={16} /></span>
            <div>
              <p className="text-lg font-semibold leading-5 text-ink">{loading ? "—" : total}</p>
              <p className="mt-1 text-[11px] text-slate-500">verified models</p>
            </div>
          </div>
        </div>

        <section aria-label="Model filters" className="mt-9 grid gap-3 rounded-2xl border border-slate-200 bg-white p-3 md:grid-cols-[minmax(240px,1fr)_200px_200px]">
          <label className="relative block">
            <span className="sr-only">Search models</span>
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={17} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, provider, model ID…" className="w-full rounded-xl border border-slate-200 bg-slate-950 py-3 pl-10 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400" />
          </label>
          <label className="relative block">
            <span className="sr-only">Filter by provider</span>
            <select value={provider} onChange={(event) => setProvider(event.target.value)} className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-950 px-3 py-3 pr-9 text-sm text-slate-700 outline-none focus:border-brand-400">
              <option value="">All providers</option>
              {providers.map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}
            </select>
            <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
          </label>
          <label className="relative block">
            <span className="sr-only">Filter by category</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)} className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-950 px-3 py-3 pr-9 text-sm text-slate-700 outline-none focus:border-brand-400">
              <option value="">All categories</option>
              {categories.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
            <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
          </label>
        </section>

        <div className="mt-4 flex items-center justify-between gap-3 text-xs text-slate-500">
          <p>{loading ? "Loading verified catalog…" : `${filtered.length} shown${total > models.length ? ` · ${models.length} of ${total} loaded` : ""}`}</p>
          {(query || provider || category) && <button type="button" onClick={() => { setQuery(""); setProvider(""); setCategory(""); }} className="inline-flex items-center gap-1 font-medium text-brand-400 hover:text-brand-300"><X size={13} /> Clear filters</button>}
        </div>

        {error && <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
        {loading ? (
          <div role="status" className="mt-6 grid gap-3">
            {[0, 1, 2].map((item) => <div key={item} className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white" />)}
          </div>
        ) : !error && models.length === 0 ? (
          <section className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-brand-400"><Cpu size={21} /></span>
            <h2 className="mt-4 text-lg font-semibold text-ink">No verified models are available</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">The catalog stays empty until an administrator configures a provider, verifies a model, and publishes its pricing.</p>
            <Link href="/docs" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-400 hover:text-brand-300">Read the API documentation <ArrowRight size={15} /></Link>
          </section>
        ) : filtered.length === 0 ? (
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
            <Search className="mx-auto text-slate-500" size={22} />
            <h2 className="mt-4 text-lg font-semibold text-ink">No matching models</h2>
            <p className="mt-2 text-sm text-slate-500">Try another search or clear the selected filters.</p>
          </section>
        ) : (
          <>
            <div className="mt-6 hidden overflow-hidden rounded-2xl border border-slate-200 bg-white md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium uppercase tracking-wide text-slate-500">
                    <tr><th className="px-5 py-3.5">Model</th><th className="px-4 py-3.5">Provider</th><th className="px-4 py-3.5">Context</th><th className="px-4 py-3.5">Input / 1M</th><th className="px-4 py-3.5">Output / 1M</th><th className="px-5 py-3.5">Availability</th><th className="px-4 py-3.5"><span className="sr-only">Details</span></th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filtered.map((model) => {
                      const price = model.prices[0];
                      return (
                        <tr key={model.id} className="transition hover:bg-slate-50">
                          <td className="max-w-[300px] px-5 py-4">
                            <p className="truncate text-sm font-semibold text-ink">{model.name}</p>
                            <p className="mt-1 truncate font-mono text-xs text-slate-500">{model.modelId}</p>
                            {model.description && <p className="mt-1 line-clamp-1 text-xs text-slate-500">{model.description}</p>}
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-600">{model.provider.name}</td>
                          <td className="px-4 py-4 text-sm text-slate-600">{model.contextWindow ? numberFormat(model.contextWindow) : "—"}</td>
                          <td className="px-4 py-4 text-sm text-slate-700">{price ? idr.format(Number(price.inputPerMillion)) : "—"}</td>
                          <td className="px-4 py-4 text-sm text-slate-700">{price ? idr.format(Number(price.outputPerMillion)) : "—"}</td>
                          <td className="px-5 py-4"><span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700"><Check size={12} /> Verified</span></td>
                          <td className="px-4 py-4"><button type="button" onClick={() => setSelected(model)} className="rounded-lg px-2 py-1.5 text-xs font-semibold text-brand-400 hover:bg-brand-50">Details</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="mt-6 grid gap-3 md:hidden">
              {filtered.map((model) => {
                const price = model.prices[0];
                return (
                  <article key={model.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-brand-400">{model.provider.name}</p>
                        <h2 className="mt-1 truncate text-base font-semibold text-ink">{model.name}</h2>
                        <p className="mt-1 break-all font-mono text-[11px] text-slate-500">{model.modelId}</p>
                        {model.description && <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">{model.description}</p>}
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-medium text-emerald-700"><Check size={11} /> Verified</span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
                      <div><p className="text-[11px] text-slate-500">Input / 1M tokens</p><p className="mt-1 text-xs font-semibold text-ink">{price ? idr.format(Number(price.inputPerMillion)) : "Price unavailable"}</p></div>
                      <div><p className="text-[11px] text-slate-500">Output / 1M tokens</p><p className="mt-1 text-xs font-semibold text-ink">{price ? idr.format(Number(price.outputPerMillion)) : "Price unavailable"}</p></div>
                    </div>
                    <button type="button" onClick={() => setSelected(model)} className="mt-3 w-full rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">View model details</button>
                  </article>
                );
              })}
            </div>
          </>
        )}
        {!loading && !error && models.length < total && (
          <div className="mt-6 flex justify-center">
            <button type="button" onClick={() => void loadMore()} disabled={loadingMore} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60">
              <ArrowDown size={15} /> {loadingMore ? "Loading models…" : `Load more models (${total - models.length} remaining)`}
            </button>
          </div>
        )}
      </main>
      <SiteFooter />
      {selected && <ModelDetails model={selected} onClose={() => setSelected(null)} />}
    </>
  );
}

function numberFormat(value: number) {
  return new Intl.NumberFormat("id-ID").format(value);
}

function ModelDetails({ model, onClose }: Readonly<{ model: Model; onClose: () => void }>) {
  const price = model.prices[0];
  const apiBase = API_BASE_URL;
  const code = `curl ${apiBase}/api/v1/chat/completions \\
  -H "Authorization: Bearer YOUR_NEXORA_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "${model.modelId}",
    "messages": [{ "role": "user", "content": "Hello" }]
  }'`;

  return (
    <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-5">
      <section role="dialog" aria-modal="true" aria-labelledby="model-detail-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-slate-200 bg-slate-950 p-5 shadow-2xl sm:rounded-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-400">{model.provider.name} · Verified</p>
            <h2 id="model-detail-title" className="mt-2 text-2xl font-bold text-ink">{model.name}</h2>
            <p className="mt-1 break-all font-mono text-xs text-slate-500">{model.modelId}</p>
          </div>
          <button type="button" autoFocus onClick={onClose} aria-label="Close model details" className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100"><X size={17} /></button>
        </div>
        <p className="mt-5 text-sm leading-6 text-slate-500">{model.description || "No description was supplied for this model."}</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Context window</p><p className="mt-1 text-sm font-semibold text-ink">{model.contextWindow ? numberFormat(model.contextWindow) : "Not supplied"}</p></div>
          <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Input / 1M tokens</p><p className="mt-1 text-sm font-semibold text-ink">{price ? idr.format(Number(price.inputPerMillion)) : "Not configured"}</p></div>
          <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Output / 1M tokens</p><p className="mt-1 text-sm font-semibold text-ink">{price ? idr.format(Number(price.outputPerMillion)) : "Not configured"}</p></div>
        </div>
        {model.capabilities.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{model.capabilities.map((item) => <span key={item} className="rounded-md border border-brand-100 bg-brand-50 px-2.5 py-1 text-xs text-brand-300">{item}</span>)}</div>}
        {model.category && <p className="mt-4 text-xs text-slate-500">Category: <span className="text-slate-700">{model.category}</span></p>}
        <h3 className="mt-7 text-sm font-semibold text-ink">Make a completion request</h3>
        <CodeBlock code={code} language="bash" compact />
        <p className="mt-3 text-xs leading-5 text-slate-500">Keep your Nexora API key in a trusted backend. Never put API keys in browser code or public repositories.</p>
      </section>
    </div>
  );
}
