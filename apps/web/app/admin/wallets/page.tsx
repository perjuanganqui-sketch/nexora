"use client";

import { FormEvent, useEffect, useState } from "react";
import { Search, Wallet } from "lucide-react";
import { AdminFeedback, AdminPageHeader, AdminPanel, AdminEmptyState } from "../../../components/admin-ui";
import { useAdminAccess } from "../../../components/admin-shell";
import { AdminUser, apiRequest } from "../../../lib/api";

interface UserList {
  data: AdminUser[];
  page: number;
  limit: number;
  total: number;
}

const idr = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 2 });

export default function AdminWalletsPage() {
  const access = useAdminAccess();
  const canAdjust = access?.can("wallets.manage") ?? false;
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<UserList | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function reload() {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(page), limit: "25" });
    if (query.trim()) params.set("q", query.trim());
    try {
      setResult(await apiRequest<UserList>(`/api/users?${params}`));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load wallet records.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void reload(); }, [page, query]);

  async function adjustWallet(event: FormEvent<HTMLFormElement>, user: AdminUser) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(user.id);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/admin/users/${user.id}/wallet-adjustments`, {
        method: "POST",
        body: { amountIdr: Number(values.get("amount")), reason: String(values.get("reason")) }
      });
      form.reset();
      setNotice(`Wallet ledger adjustment recorded for ${user.username}.`);
      await reload();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not record wallet adjustment.");
    } finally {
      setBusy("");
    }
  }

  const pages = Math.max(1, Math.ceil((result?.total ?? 0) / 25));

  return (
    <div>
      <AdminPageHeader
        eyebrow="Business"
        title="Wallets"
        description="Customer balances and recorded usage. Wallet credits are liabilities; usage is not currently deducted and balances do not represent revenue."
      />
      <AdminFeedback error={error} notice={notice} />
      <div className="admin-toolbar">
        <label className="admin-control"><Search size={14} /><input value={query} onChange={(event) => { setPage(1); setQuery(event.target.value); }} placeholder="Search customer accounts" aria-label="Search wallets by customer" /></label>
        <span className="admin-toolbar__spacer" />
        <span className="admin-result-count">{result?.total ?? 0} accounts · page {page} / {pages}</span>
      </div>
      <AdminPanel title="Customer wallet balances" description="Balances are shown from the wallet ledger and can be adjusted with an audited ledger entry">
        {loading ? <p role="status" className="admin-loading-line">Loading customer balances…</p> : !result?.data.length ? (
          <AdminEmptyState title="No wallet records" description={query ? "No accounts matched your search." : "Customer wallets will appear here when accounts are created."} />
        ) : <div className="admin-table-wrap"><table className="admin-table">
          <thead><tr><th>Customer</th><th>Account</th><th>Wallet balance</th><th>Recorded requests</th><th>Provider cost</th><th>Action</th></tr></thead>
          <tbody>{result.data.map((user) => <tr key={user.id}>
            <td><strong className="admin-table-primary">{user.username}</strong><small>{user.email}</small></td>
            <td><span className={`admin-status ${user.status === "ACTIVE" ? "admin-status--success" : user.status === "SUSPENDED" ? "admin-status--danger" : "admin-status--warning"}`}>{user.status}</span></td>
            <td className="admin-number-cell">{idr.format(Number(user.walletBalanceIdr))}</td>
            <td>{user.recordedRequests.toLocaleString("id-ID")}</td>
            <td className="admin-number-cell">{idr.format(Number(user.providerCostIdr))}</td>
            <td>{canAdjust ? <details className="admin-row-action">
              <summary><Wallet size={13} /> Adjust</summary>
              <form onSubmit={(event) => void adjustWallet(event, user)} className="admin-wallet-form">
                <label>Amount in IDR<input name="amount" type="number" step="0.01" min="-900000000000" max="900000000000" required className="admin-input" placeholder="Positive or negative" /></label>
                <label>Reason<input name="reason" minLength={8} maxLength={500} required className="admin-input" placeholder="Explain this ledger adjustment" /></label>
                <button type="submit" disabled={Boolean(busy)} className="admin-button admin-button--primary">{busy === user.id ? "Recording…" : "Record adjustment"}</button>
              </form>
            </details> : <span className="admin-muted">Read only</span>}</td>
          </tr>)}</tbody>
        </table></div>}
      </AdminPanel>
      {result && <div className="admin-pagination"><button type="button" className="admin-button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Previous</button><button type="button" className="admin-button" disabled={page >= pages || loading} onClick={() => setPage((value) => value + 1)}>Next</button></div>}
    </div>
  );
}
