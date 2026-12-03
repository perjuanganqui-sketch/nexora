"use client";

import { useEffect, useState } from "react";
import { AdminEmptyState, AdminFeedback, AdminPageHeader, AdminPanel } from "../../../components/admin-ui";
import { apiRequest } from "../../../lib/api";

interface UsageEntry {
  id: string;
  inputTokens: number;
  outputTokens: number;
  costIdr: string;
  requestCount: number;
  latencyMs: number | null;
  createdAt: string;
  user: { id: string; username: string; email: string };
  apiKey: { name: string; prefix: string } | null;
  model: { name: string; modelId: string; provider: { name: string; slug: string } };
}

interface UsageResponse {
  data: UsageEntry[];
  page: number;
  limit: number;
  total: number;
  note: string;
}

const idr = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 4 });

export default function AdminUsagePage() {
  const [range, setRange] = useState("30d");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<UsageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    apiRequest<UsageResponse>(`/api/admin/usage?range=${range}&page=${page}&limit=25`)
      .then((response) => { if (active) setResult(response); })
      .catch((requestError: Error) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, range]);

  const pages = Math.max(1, Math.ceil((result?.total ?? 0) / 25));
  return (
    <div>
      <AdminPageHeader
        eyebrow="Business"
        title="Usage & analytics"
        description="Recorded successful completions and provider costs. Customer billing is not implemented and these values are not customer charges."
        actions={<label className="admin-control">Period<select value={range} onChange={(event) => { setPage(1); setRange(event.target.value); }} aria-label="Usage time period"><option value="today">Today</option><option value="7d">7 days</option><option value="30d">30 days</option><option value="90d">90 days</option></select></label>}
      />
      <AdminFeedback error={error} />
      <AdminPanel title="Completion records" description={`${result?.total ?? 0} records · page ${page} of ${pages}`}>
        {loading ? <p role="status" className="admin-loading-line">Loading usage records…</p> : !result?.data.length ? (
          <AdminEmptyState title="No usage records" description="No successful completion usage has been recorded in this period." />
        ) : <div className="admin-table-wrap"><table className="admin-table admin-usage-table">
          <thead><tr><th>Time</th><th>Customer</th><th>Model</th><th>API key</th><th>Tokens in / out</th><th>Requests</th><th>Provider cost</th><th>Latency</th></tr></thead>
          <tbody>{result.data.map((entry) => <tr key={entry.id}>
            <td>{new Date(entry.createdAt).toLocaleString("id-ID")}</td>
            <td><strong className="admin-table-primary">{entry.user.username}</strong><small>{entry.user.email}</small></td>
            <td><strong className="admin-table-primary">{entry.model.name}</strong><small className="admin-mono">{entry.model.modelId} · {entry.model.provider.name}</small></td>
            <td>{entry.apiKey ? <><strong className="admin-table-primary">{entry.apiKey.name}</strong><small className="admin-mono">{entry.apiKey.prefix}…</small></> : "Unavailable"}</td>
            <td className="admin-number-cell">{entry.inputTokens.toLocaleString("id-ID")} / {entry.outputTokens.toLocaleString("id-ID")}</td>
            <td>{entry.requestCount}</td>
            <td className="admin-number-cell">{idr.format(Number(entry.costIdr))}</td>
            <td>{entry.latencyMs == null ? "—" : `${entry.latencyMs} ms`}</td>
          </tr>)}</tbody>
        </table></div>}
        {result && <p className="admin-table-footnote">{result.note}</p>}
      </AdminPanel>
      {result && <div className="admin-pagination"><button type="button" className="admin-button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Previous</button><button type="button" className="admin-button" disabled={page >= pages || loading} onClick={() => setPage((value) => value + 1)}>Next</button></div>}
    </div>
  );
}
