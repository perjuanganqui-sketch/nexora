"use client";

import { useEffect, useState } from "react";
import { AdminEmptyState, AdminFeedback, AdminPageHeader, AdminPanel } from "../../../components/admin-ui";
import { apiRequest } from "../../../lib/api";

interface AuditEvent {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  createdAt: string;
  actor: { id: string; username: string; email: string } | null;
}

interface AuditResponse {
  data: AuditEvent[];
  page: number;
  limit: number;
  total: number;
}

export default function AdminAuditLogsPage() {
  const [result, setResult] = useState<AuditResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    apiRequest<AuditResponse>(`/api/admin/audit-logs?range=30d&page=${page}&limit=50`)
      .then((response) => { if (active) setResult(response); })
      .catch((requestError: Error) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page]);

  const pages = Math.max(1, Math.ceil((result?.total ?? 0) / 50));
  return (
    <div>
      <AdminPageHeader eyebrow="System" title="Audit logs" description="Administrative actions from the last 30 days. Sensitive event metadata is intentionally omitted." />
      <AdminFeedback error={error} />
      <AdminPanel title="Administrative activity" description={`${result?.total ?? 0} events · page ${page} of ${pages}`}>
        {loading ? <p role="status" className="admin-loading-line">Loading audit events…</p> : !result?.data.length ? (
          <AdminEmptyState title="No audit events" description="Administrative actions will appear here when recorded." />
        ) : <div className="admin-table-wrap"><table className="admin-table admin-audit-table">
          <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Entity</th><th>Entity ID</th></tr></thead>
          <tbody>{result.data.map((event) => <tr key={event.id}>
            <td>{new Date(event.createdAt).toLocaleString("id-ID")}</td>
            <td>{event.actor ? <><strong className="admin-table-primary">{event.actor.username}</strong><small>{event.actor.email}</small></> : "System"}</td>
            <td className="admin-mono">{event.action}</td><td>{event.entity}</td><td className="admin-mono">{event.entityId ?? "—"}</td>
          </tr>)}</tbody>
        </table></div>}
      </AdminPanel>
      {result && <div className="admin-pagination"><button type="button" className="admin-button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Previous</button><button type="button" className="admin-button" disabled={page >= pages || loading} onClick={() => setPage((value) => value + 1)}>Next</button></div>}
    </div>
  );
}
