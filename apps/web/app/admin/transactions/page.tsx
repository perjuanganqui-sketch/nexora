"use client";

import { useEffect, useState } from "react";
import { AdminEmptyState, AdminFeedback, AdminPageHeader, AdminPanel } from "../../../components/admin-ui";
import { apiRequest } from "../../../lib/api";

interface TransactionResponse {
  payments: {
    data: Array<{
      id: string; amountIdr: string; provider: string; externalId: string | null;
      status: string; paidAt: string | null; createdAt: string;
      user: { id: string; username: string; email: string };
    }>;
    total: number;
  };
  walletLedger: {
    data: Array<{
      id: string; amountIdr: string; type: string; description: string | null;
      createdAt: string; user: { id: string; username: string; email: string };
    }>;
    total: number;
  };
  page: number;
  limit: number;
  note: string;
}

const idr = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 2 });

export default function AdminTransactionsPage() {
  const [result, setResult] = useState<TransactionResponse | null>(null);
  const [range, setRange] = useState("30d");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    apiRequest<TransactionResponse>(`/api/admin/transactions?range=${range}&page=${page}&limit=25`)
      .then((response) => { if (active) setResult(response); })
      .catch((requestError: Error) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, range]);

  const pages = Math.max(1, Math.ceil(Math.max(result?.payments.total ?? 0, result?.walletLedger.total ?? 0) / 25));
  return (
    <div>
      <AdminPageHeader
        eyebrow="Business"
        title="Transactions"
        description="Read-only payment status and wallet ledger entries. Deposits remain customer funds; billing revenue is not recorded."
        actions={<label className="admin-control">Period<select value={range} onChange={(event) => { setPage(1); setRange(event.target.value); }} aria-label="Transaction time period"><option value="today">Today</option><option value="7d">7 days</option><option value="30d">30 days</option><option value="90d">90 days</option></select></label>}
      />
      <AdminFeedback error={error} />
      {result && <p className="admin-finance-caution">{result.note}</p>}
      {loading ? <div role="status" className="admin-loading-line">Loading financial records…</div> : (
        <div className="admin-transaction-stack">
          <AdminPanel title="Payment transactions" description={`${result?.payments.total ?? 0} records`}>
            {!result?.payments.data.length ? <AdminEmptyState title="No payment transactions" description="No payment records exist for the selected period." /> : (
              <div className="admin-table-wrap"><table className="admin-table admin-finance-table">
                <thead><tr><th>Created</th><th>Customer</th><th>Provider</th><th>External reference</th><th>Amount</th><th>Status</th><th>Paid at</th></tr></thead>
                <tbody>{result.payments.data.map((item) => <tr key={item.id}>
                  <td>{new Date(item.createdAt).toLocaleString("id-ID")}</td>
                  <td><strong className="admin-table-primary">{item.user.username}</strong><small>{item.user.email}</small></td>
                  <td>{item.provider}</td><td className="admin-mono">{item.externalId ?? "—"}</td>
                  <td className="admin-number-cell">{idr.format(Number(item.amountIdr))}</td>
                  <td><span className={`admin-status ${item.status === "PAID" ? "admin-status--success" : item.status === "PENDING" ? "admin-status--warning" : "admin-status--neutral"}`}>{item.status}</span></td>
                  <td>{item.paidAt ? new Date(item.paidAt).toLocaleString("id-ID") : "—"}</td>
                </tr>)}</tbody>
              </table></div>
            )}
          </AdminPanel>
          <AdminPanel title="Wallet ledger" description={`${result?.walletLedger.total ?? 0} entries`}>
            {!result?.walletLedger.data.length ? <AdminEmptyState title="No wallet ledger entries" description="Recorded wallet adjustments and credits will appear here." /> : (
              <div className="admin-table-wrap"><table className="admin-table admin-finance-table">
                <thead><tr><th>Created</th><th>Customer</th><th>Type</th><th>Description</th><th>Amount</th></tr></thead>
                <tbody>{result.walletLedger.data.map((item) => <tr key={item.id}>
                  <td>{new Date(item.createdAt).toLocaleString("id-ID")}</td>
                  <td><strong className="admin-table-primary">{item.user.username}</strong><small>{item.user.email}</small></td>
                  <td>{item.type}</td><td>{item.description ?? "—"}</td>
                  <td className="admin-number-cell">{idr.format(Number(item.amountIdr))}</td>
                </tr>)}</tbody>
              </table></div>
            )}
          </AdminPanel>
        </div>
      )}
      {result && <div className="admin-pagination"><span className="admin-result-count">Page {page} / {pages}</span><button type="button" className="admin-button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Previous</button><button type="button" className="admin-button" disabled={page >= pages || loading} onClick={() => setPage((value) => value + 1)}>Next</button></div>}
    </div>
  );
}
