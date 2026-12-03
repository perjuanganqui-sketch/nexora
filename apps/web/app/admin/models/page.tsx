"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowDownUp, Plus, Search } from "lucide-react";
import { AdminEmptyState, AdminFeedback, AdminPageHeader, AdminPanel } from "../../../components/admin-ui";
import { AdminProvider, apiRequest } from "../../../lib/api";

type SortMode = "name" | "input-price" | "output-price";

export default function AdminModelsPage() {
  const [providers, setProviders] = useState<AdminProvider[]>([]);
  const [search, setSearch] = useState("");
  const [providerFilter, setProviderFilter] = useState("all");
  const [availability, setAvailability] = useState("all");
  const [sort, setSort] = useState<SortMode>("name");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest<AdminProvider[]>("/api/admin/providers")
      .then((data) => { if (active) setProviders(data); })
      .catch((requestError: Error) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const models = useMemo(() => {
    const all = providers.flatMap((provider) => provider.models.map((model) => ({ ...model, provider })));
    const filtered = all.filter((model) =>
      (providerFilter === "all" || model.provider.slug === providerFilter) &&
      (availability === "all" || (availability === "active" ? model.isAvailable : !model.isAvailable)) &&
      `${model.name} ${model.modelId} ${model.provider.name} ${model.capabilities.join(" ")}`.toLowerCase().includes(search.trim().toLowerCase())
    );
    return filtered.sort((a, b) => {
      if (sort === "input-price") return Number(a.price?.inputPerMillion ?? Infinity) - Number(b.price?.inputPerMillion ?? Infinity);
      if (sort === "output-price") return Number(a.price?.outputPerMillion ?? Infinity) - Number(b.price?.outputPerMillion ?? Infinity);
      return a.name.localeCompare(b.name);
    });
  }, [availability, providerFilter, providers, search, sort]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="AI infrastructure"
        title="Model catalog"
        description="Configured models, live availability, and customer-facing token rates. Only verified models are exposed to API customers."
        actions={<Link href="/admin/providers" className="admin-button admin-button--primary"><Plus size={14} /> Add model</Link>}
      />
      <AdminFeedback error={error} />
      <div className="admin-toolbar">
        <label className="admin-control"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, ID, capability" /></label>
        <label className="admin-control"><span className="admin-sr-only">Provider filter</span><select value={providerFilter} onChange={(event) => setProviderFilter(event.target.value)}><option value="all">All providers</option>{providers.map((provider) => <option key={provider.slug} value={provider.slug}>{provider.name}</option>)}</select></label>
        <label className="admin-control"><span className="admin-sr-only">Availability filter</span><select value={availability} onChange={(event) => setAvailability(event.target.value)}><option value="all">All availability</option><option value="active">Available</option><option value="inactive">Inactive</option></select></label>
        <label className="admin-control"><ArrowDownUp size={13} /><select value={sort} onChange={(event) => setSort(event.target.value as SortMode)}><option value="name">Name</option><option value="input-price">Lowest input rate</option><option value="output-price">Lowest output rate</option></select></label>
        <span className="admin-toolbar__spacer" />
        <span className="admin-result-count">{numberLabel(models.length)} models</span>
      </div>
      <AdminPanel title="Configured models" description="Rates shown in IDR per one million tokens">
        {loading ? <div role="status" className="admin-loading-line">Loading model records…</div> : !models.length ? (
          <AdminEmptyState title={search ? "No matching models" : "No model configurations yet"} description={search ? "Try another search or remove a filter." : "Add a model with its provider-documented ID and current provider costs."} />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table admin-model-table">
              <thead><tr><th>Model</th><th>Provider</th><th>Capabilities</th><th>Context</th><th>Input / 1M</th><th>Output / 1M</th><th>State</th><th>Manage</th></tr></thead>
              <tbody>
                {models.map((model) => (
                  <tr key={model.id}>
                    <td><strong className="admin-table-primary">{model.name}</strong><small className="admin-mono">{model.modelId}</small></td>
                    <td><span className="admin-provider-cell"><span className="admin-provider-monogram">{model.provider.name.slice(0, 1)}</span>{model.provider.name}</span></td>
                    <td>{model.capabilities.length ? model.capabilities.join(" · ") : model.category ?? "—"}</td>
                    <td>{model.contextWindow ? `${model.contextWindow.toLocaleString("id-ID")} tokens` : "—"}</td>
                    <td className="admin-number-cell">{model.price ? formatIdr(model.price.inputPerMillion) : "—"}</td>
                    <td className="admin-number-cell">{model.price ? formatIdr(model.price.outputPerMillion) : "—"}</td>
                    <td><span className={`admin-status ${model.isAvailable ? "admin-status--success" : "admin-status--neutral"}`}>{model.isAvailable ? "Verified" : "Inactive"}</span></td>
                    <td><Link href={`/admin/providers#provider-${model.provider.slug}`} className="admin-table-action">Configure</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminPanel>
    </div>
  );
}

function numberLabel(value: number) {
  return new Intl.NumberFormat("id-ID").format(value);
}

function formatIdr(value: string) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 4 }).format(Number(value));
}
