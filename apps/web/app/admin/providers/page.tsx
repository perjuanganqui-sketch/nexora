"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, ChevronDown, ExternalLink, Plus, RefreshCw, Search, ShieldCheck, X } from "lucide-react";
import { AdminProvider, apiRequest } from "../../../lib/api";
import { PROVIDER_DIRECTORY, ProviderDirectoryEntry } from "../../../lib/provider-directory";
import { ProviderLogo } from "../../../components/provider-logo";
import { useAdminAccess } from "../../../components/admin-shell";
import { AdminFeedback, AdminPageHeader } from "../../../components/admin-ui";

function providerStatus(provider: AdminProvider | undefined, entry: ProviderDirectoryEntry) {
  if (!entry.integrated) return { label: "Not integrated", style: "border-slate-700 bg-slate-800/60 text-slate-400" };
  if (!provider?.credentialConfigured) return { label: "Not configured", style: "border-amber-400/20 bg-amber-400/10 text-amber-200" };
  if (provider.status === "CONNECTED") return { label: "Connected", style: "border-emerald-400/20 bg-emerald-400/10 text-emerald-200" };
  if (provider.status === "DISABLED") return { label: "Disabled", style: "border-slate-700 bg-slate-800/60 text-slate-300" };
  return { label: "Connection unverified", style: "border-amber-400/20 bg-amber-400/10 text-amber-200" };
}

export default function AdminProvidersPage() {
  const access = useAdminAccess();
  const canManage = access?.can("providers.manage") ?? false;
  const [providers, setProviders] = useState<AdminProvider[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [formSlug, setFormSlug] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest<AdminProvider[]>("/api/admin/providers");
      setProviders(data);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load providers.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const providerBySlug = useMemo(() => new Map(providers.map((provider) => [provider.slug, provider])), [providers]);
  const visibleDirectory = useMemo(() => PROVIDER_DIRECTORY.filter((entry) => {
    const provider = providerBySlug.get(entry.slug);
    const matchesSearch = `${entry.name} ${entry.slug}`.toLowerCase().includes(search.trim().toLowerCase());
    const matchesFilter = filter === "all" ||
      (filter === "integrated" && entry.integrated) ||
      (filter === "connected" && provider?.status === "CONNECTED") ||
      (filter === "unavailable" && !entry.integrated);
    return matchesSearch && matchesFilter;
  }), [filter, providerBySlug, search]);
  const integratedProviders = visibleDirectory.filter((entry) => entry.integrated);
  const otherProviders = visibleDirectory.filter((entry) => !entry.integrated);

  async function addModel(event: FormEvent<HTMLFormElement>, entry: ProviderDirectoryEntry) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(`add:${entry.slug}`);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/admin/providers/${entry.slug}/models`, {
        method: "POST",
        body: {
          commercialTermsReviewed: values.get("commercialTermsReviewed") === "on",
          modelId: String(values.get("modelId")),
          providerModelId: String(values.get("providerModelId")),
          name: String(values.get("name")),
          description: String(values.get("description") || ""),
          category: String(values.get("category") || ""),
          contextWindow: values.get("contextWindow") ? Number(values.get("contextWindow")) : undefined,
          providerInputCostPerMillion: Number(values.get("inputCost")),
          providerOutputCostPerMillion: Number(values.get("outputCost")),
          markupPercent: Number(values.get("markup"))
        }
      });
      form.reset();
      setFormSlug(null);
      setNotice(`${entry.name} model saved as inactive. Verify it before making it available to customers.`);
      await reload();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not add model.");
    } finally {
      setBusy("");
    }
  }

  async function verifyModel(slug: string, modelId: string) {
    setBusy(`verify:${modelId}`);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/admin/providers/${slug}/models/${encodeURIComponent(modelId)}/verify`, { method: "POST" });
      setNotice(`${modelId} passed a live connection test and is now available.`);
      await reload();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Provider verification failed.");
    } finally {
      setBusy("");
    }
  }

  async function disableModel(slug: string, modelId: string) {
    setBusy(`disable:${modelId}`);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/admin/providers/${slug}/models/${encodeURIComponent(modelId)}/availability`, {
        method: "PATCH",
        body: { isAvailable: false }
      });
      setNotice(`${modelId} has been disabled.`);
      await reload();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not disable model.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="AI infrastructure"
        title="Provider directory"
        description="Only Gemini, Groq, and OpenRouter have Nexora gateway adapters. Other entries are discovery references, not active integrations."
      />
      <AdminFeedback error={error} notice={notice} />
      <div className="admin-toolbar">
        <label className="admin-control"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search providers" aria-label="Search providers" /></label>
        <label className="admin-control"><span className="admin-sr-only">Provider filter</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">All directory entries</option><option value="integrated">Nexora integrated</option><option value="connected">Verified connected</option><option value="unavailable">Not integrated</option></select></label>
        <span className="admin-toolbar__spacer" />
        <span className="admin-result-count">{visibleDirectory.length} providers</span>
      </div>

      <section className="admin-provider-section">
        <div className="admin-section-heading"><div><h2>Nexora integrations</h2><p>Configured provider records and model verification status</p></div><span>{integratedProviders.length} integrations</span></div>
        <div className="admin-provider-grid">
        {integratedProviders.map((entry) => {
          const provider = providerBySlug.get(entry.slug);
          const status = providerStatus(provider, entry);
          const domain = new URL(entry.websiteUrl).hostname;
          const logo = provider?.logoUrl ?? (entry.simpleIconSlug ? `https://cdn.simpleicons.org/${entry.simpleIconSlug}` : `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`);
          return (
            <article id={`provider-${entry.slug}`} key={entry.slug} className="admin-provider-card">
              <div className="admin-provider-card__heading">
                <ProviderLogo src={logo} name={entry.name} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold text-slate-100">{entry.name}</h2>
                    <span className={`admin-status ${provider?.status === "CONNECTED" ? "admin-status--success" : provider?.credentialConfigured ? "admin-status--warning" : "admin-status--neutral"}`}>{status.label}</span>
                  </div>
                  <p className="admin-provider-description">{provider?.credentialConfigured ? "Gateway credential detected; availability depends on the latest provider verification." : "Nexora adapter is available; configure its server-side credential to enable verification."}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                    <a href={entry.websiteUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-slate-400 hover:text-blue-300">Website <ExternalLink size={12} /></a>
                    <a href={entry.docsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-slate-400 hover:text-blue-300">API docs <ExternalLink size={12} /></a>
                  </div>
                  {entry.integrated && provider && (
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span>{provider.models.length} configured models</span>
                      <span>Last verified: {provider.lastVerifiedAt ? new Date(provider.lastVerifiedAt).toLocaleString("id-ID") : "Never"}</span>
                    </div>
                  )}
                  {!entry.integrated && (
                    <p className="mt-3 text-xs leading-5 text-slate-500">No Nexora adapter is configured for this provider yet. It cannot be used for customer requests.</p>
                  )}
                </div>
                {canManage && (
                  <button type="button" onClick={() => setFormSlug(formSlug === entry.slug ? null : entry.slug)} className="admin-button">
                    {formSlug === entry.slug ? <X size={14} /> : <Plus size={14} />}
                    {formSlug === entry.slug ? "Close" : "Add model"}
                  </button>
                )}
              </div>

              {entry.integrated && (
                <div className="admin-provider-card__credential">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-slate-300">Credential reference</p>
                      <p className="mt-1 font-mono text-xs text-slate-500">{provider?.credentialRef ?? `${entry.slug.toUpperCase()}_API_KEY`} · secret value never shown</p>
                    </div>
                    {provider?.credentialConfigured ? (
                      <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300"><ShieldCheck size={14} /> Credential detected</span>
                    ) : (
                      <span className="text-xs text-amber-300">Set server environment variable</span>
                    )}
                  </div>
                </div>
              )}

              {entry.integrated && provider?.models.length ? (
                <div className="admin-provider-models">
                  {provider.models.map((model) => (
                    <div key={model.id} className="admin-provider-model">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium text-slate-100">{model.name}</p>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] ${model.isAvailable ? "bg-emerald-400/10 text-emerald-300" : "bg-slate-800 text-slate-400"}`}>{model.isAvailable ? "Available" : "Inactive"}</span>
                        </div>
                        <p className="mt-1 truncate font-mono text-xs text-slate-500">{model.modelId} · {model.providerModelId}</p>
                      </div>
                      {canManage && (
                        <div className="flex shrink-0 flex-wrap gap-2">
                          {model.isAvailable ? (
                            <button type="button" disabled={Boolean(busy)} onClick={() => void disableModel(entry.slug, model.modelId)} className="admin-button">
                              {busy === `disable:${model.modelId}` ? "Disabling…" : "Disable"}
                            </button>
                          ) : (
                            <button type="button" disabled={Boolean(busy) || !provider.credentialConfigured} title={!provider.credentialConfigured ? "Configure the server environment variable first." : "Live test may incur provider charges."} onClick={() => void verifyModel(entry.slug, model.modelId)} className="admin-button admin-button--primary">
                              <RefreshCw size={13} className={busy === `verify:${model.modelId}` ? "animate-spin" : ""} />
                              {busy === `verify:${model.modelId}` ? "Testing…" : "Test & activate"}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : entry.integrated ? (
                <div className="admin-provider-card__empty">
                  No model configurations yet. Add a verified provider model ID and actual provider pricing to begin.
                </div>
              ) : null}

              {entry.integrated && formSlug === entry.slug && canManage && (
                <form onSubmit={(event) => void addModel(event, entry)} className="admin-provider-form">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-100">Add inactive model</h3>
                      <p className="mt-1 text-xs text-slate-500">Enter model IDs and provider costs from the provider's current documentation/account.</p>
                    </div>
                    <ChevronDown size={16} className="mt-1 text-slate-500" />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs text-slate-400">Nexora model ID<input name="modelId" required maxLength={120} pattern="[a-zA-Z0-9][a-zA-Z0-9._-]{0,119}" placeholder="public-model-alias" className="admin-input mt-1" /></label>
                    <label className="text-xs text-slate-400">Provider model ID<input name="providerModelId" required maxLength={220} placeholder={entry.slug === "gemini" ? "gemini/model-name" : `${entry.slug}/model-name`} className="admin-input mt-1" /></label>
                    <label className="text-xs text-slate-400">Display name<input name="name" required maxLength={120} placeholder="Provider display name" className="admin-input mt-1" /></label>
                    <label className="text-xs text-slate-400">Model category<input name="category" maxLength={80} placeholder="chat, reasoning, vision…" className="admin-input mt-1" /></label>
                    <label className="text-xs text-slate-400">Provider input cost / 1M tokens (IDR)<input name="inputCost" type="number" min="0" max="900000000" step="any" required placeholder="Required actual rate" className="admin-input mt-1" /></label>
                    <label className="text-xs text-slate-400">Provider output cost / 1M tokens (IDR)<input name="outputCost" type="number" min="0" max="900000000" step="any" required placeholder="Required actual rate" className="admin-input mt-1" /></label>
                    <label className="text-xs text-slate-400">Markup (%)<input name="markup" type="number" min="0" max="1000" step="any" required placeholder="0" className="admin-input mt-1" /></label>
                    <label className="text-xs text-slate-400">Context window<input name="contextWindow" type="number" min="1" max="10000000" step="1" placeholder="Optional verified value" className="admin-input mt-1" /></label>
                    <label className="text-xs text-slate-400 sm:col-span-2">Description<input name="description" maxLength={500} placeholder="Optional description" className="admin-input mt-1" /></label>
                  </div>
                  <label className="flex items-start gap-2 text-xs leading-5 text-slate-400">
                    <input type="checkbox" name="commercialTermsReviewed" required className="mt-1 accent-blue-500" />
                    I reviewed this provider's current terms and confirm my intended usage is allowed.
                  </label>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="max-w-lg text-[11px] leading-5 text-slate-500">Provider keys stay in the API server environment. A live verification request can incur provider charges.</p>
                    <button type="submit" disabled={Boolean(busy)} className="admin-button admin-button--primary">{busy === `add:${entry.slug}` ? "Saving…" : "Save inactive model"}</button>
                  </div>
                </form>
              )}
            </article>
          );
        })}
        </div>
      </section>

      {otherProviders.length > 0 && (
        <details className="admin-directory-section">
          <summary><span>Additional provider references</span><small>{otherProviders.length} not integrated into Nexora</small></summary>
          <div className="admin-directory-list">
            {otherProviders.map((entry) => {
              const domain = new URL(entry.websiteUrl).hostname;
              const logo = entry.simpleIconSlug ? `https://cdn.simpleicons.org/${entry.simpleIconSlug}` : `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
              return <article key={entry.slug} className="admin-directory-row">
                <ProviderLogo src={logo} name={entry.name} />
                <div><strong>{entry.name}</strong><small>No Nexora gateway adapter configured</small></div>
                <a href={entry.websiteUrl} target="_blank" rel="noreferrer" aria-label={`Visit ${entry.name} website`}><ExternalLink size={14} /></a>
              </article>;
            })}
          </div>
        </details>
      )}
      {!loading && visibleDirectory.length === 0 && <p className="admin-inline-empty">No providers match this search.</p>}
      {loading && <p role="status" className="admin-loading-line">Loading provider configuration…</p>}
      {!canManage && !loading && <p className="mt-6 text-xs text-slate-500">Your role can view provider status but does not have permission to change configuration.</p>}
    </div>
  );
}
