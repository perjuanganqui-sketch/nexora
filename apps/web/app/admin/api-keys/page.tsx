"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { AdminEmptyState, AdminFeedback, AdminPageHeader, AdminPanel } from "../../../components/admin-ui";
import { apiRequest } from "../../../lib/api";

interface AdminApiKey {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
  dailyRequestLimit: number | null;
  monthlyBudgetIdr: string | null;
  usageRecordCount: number;
  lastUsedAt: string | null;
  user: { id: string; username: string; email: string; status: string };
}

interface ApiKeyResponse {
  data: AdminApiKey[];
  page: number;
  limit: number;
  total: number;
}

export default function AdminApiKeysPage() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<ApiKeyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: "25" });
    if (query.trim()) params.set("q", query.trim());
    apiRequest<ApiKeyResponse>(`/api/admin/api-keys?${params}`)
      .then((data) => { if (active) setResult(data); })
      .catch((requestError: Error) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, query]);

  const pages = Math.max(1, Math.ceil((result?.total ?? 0) / 25));

  return (
    <div>
      <AdminPageHeader
        eyebrow="Business"
        title="API keys"
        description="Customer key metadata only. Secret values and hashes are never returned by this endpoint."
        actions={<Link href="/admin/users" className="admin-button">Customer accounts <ArrowRight size={13} /></Link>}
      />
      <AdminFeedback error={error} />
      <div className="admin-toolbar">
        <label className="admin-control"><Search size={14} /><input value={query} onChange={(event) => { setPage(1); setQuery(event.target.value); }} placeholder="Search key, prefix, or customer" aria-label="Search API keys" /></label>
        <span className="admin-toolbar__spacer" />
        <span className="admin-result-count">{result?.total ?? 0} keys · page {page} / {pages}</span>
      </div>
      <AdminPanel title="Customer key inventory" description="Prefixes are masked identifiers, not usable API credentials">
        {loading ? <p role="status" className="admin-loading-line">Loading key metadata…</p> : !result?.data.length ? (
          <AdminEmptyState title="No API keys found" description={query ? "Try a different search term." : "Customer API keys will appear here after they are created."} />
        ) : <div className="admin-table-wrap"><table className="admin-table">
          <thead><tr><th>Key</th><th>Customer</th><th>State</th><th>Usage records</th><th>Last used</th><th>Request limit</th><th>Monthly budget</th><th>Created</th></tr></thead>
          <tbody>{result.data.map((key) => {
            const state = key.revokedAt ? { label: "Revoked", kind: "danger" } : key.expiresAt && new Date(key.expiresAt) <= new Date() ? { label: "Expired", kind: "neutral" } : key.user.status !== "ACTIVE" ? { label: "Owner inactive", kind: "warning" } : { label: "Active", kind: "success" };
            return <tr key={key.id}>
              <td><strong className="admin-table-primary">{key.name}</strong><small className="admin-mono">{key.prefix}…</small></td>
              <td><strong className="admin-table-primary">{key.user.username}</strong><small>{key.user.email}</small></td>
              <td><span className={`admin-status admin-status--${state.kind}`}>{state.label}</span></td>
              <td>{key.usageRecordCount.toLocaleString("id-ID")}</td>
              <td>{key.lastUsedAt ? new Date(key.lastUsedAt).toLocaleString("id-ID") : "Never"}</td>
              <td>{key.dailyRequestLimit?.toLocaleString("id-ID") ?? "Not set"}</td>
              <td>{key.monthlyBudgetIdr ? `${new Intl.NumberFormat("id-ID").format(Number(key.monthlyBudgetIdr))} IDR` : "Not set"}</td>
              <td>{new Date(key.createdAt).toLocaleDateString("id-ID")}</td>
            </tr>;
          })}</tbody>
        </table></div>}
      </AdminPanel>
      {result && <div className="admin-pagination"><button type="button" className="admin-button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Previous</button><button type="button" className="admin-button" disabled={page >= pages || loading} onClick={() => setPage((value) => value + 1)}>Next</button></div>}
    </div>
  );
}
