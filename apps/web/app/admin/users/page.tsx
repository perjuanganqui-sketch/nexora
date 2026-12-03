"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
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

export default function AdminUsersPage() {
  const access = useAdminAccess();
  const canManageUsers = access?.can("users.manage") ?? false;
  const canManageWallets = access?.can("wallets.manage") ?? false;
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<UserList | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(page), limit: "25" });
    if (query.trim()) params.set("q", query.trim());
    if (status) params.set("status", status);
    try {
      setResult(await apiRequest<UserList>(`/api/users?${params}`));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load users.");
    } finally {
      setLoading(false);
    }
  }, [page, query, status]);

  useEffect(() => { void reload(); }, [reload]);

  async function updateStatus(user: AdminUser) {
    const next = user.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    setBusy(`status:${user.id}`);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/users/${user.id}/status`, { method: "PATCH", body: { status: next } });
      setNotice(`${user.username} is now ${next.toLowerCase()}.`);
      await reload();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not update account status.");
    } finally {
      setBusy("");
    }
  }

  async function adjustWallet(event: FormEvent<HTMLFormElement>, user: AdminUser) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(`wallet:${user.id}`);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/admin/users/${user.id}/wallet-adjustments`, {
        method: "POST",
        body: { amountIdr: Number(values.get("amount")), reason: String(values.get("reason")) }
      });
      form.reset();
      setNotice(`Wallet adjustment for ${user.username} was recorded.`);
      await reload();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not adjust wallet.");
    } finally {
      setBusy("");
    }
  }

  const pages = Math.max(1, Math.ceil((result?.total ?? 0) / 25));

  return (
    <div>
      <AdminPageHeader
        eyebrow="Business"
        title="Customers"
        description="Account status, roles, wallet balances, key counts, and recorded usage. Passwords and API key secrets are never exposed."
      />
      <AdminFeedback error={error} notice={notice} />
      <div className="admin-toolbar">
        <label className="admin-control"><Search size={14} /><input value={query} onChange={(event) => { setPage(1); setQuery(event.target.value); }} placeholder="Search username or email" aria-label="Search users" /></label>
        <label className="admin-control"><span className="admin-sr-only">Filter users by status</span><select value={status} onChange={(event) => { setPage(1); setStatus(event.target.value); }}><option value="">All statuses</option><option value="ACTIVE">Active</option><option value="PENDING">Pending</option><option value="SUSPENDED">Suspended</option></select></label>
        <span className="admin-toolbar__spacer" />
        <span className="admin-result-count">{result?.total ?? 0} accounts · page {page} / {pages}</span>
      </div>
      <AdminPanel title="Customer accounts" description="Customer balances are not revenue; provider cost is not billed customer usage">
        {loading ? <p role="status" className="admin-loading-line">Loading user records…</p> : !result?.data.length ? (
          <AdminEmptyState title="No matching users" description="Try a different search or status filter." />
        ) : <div className="admin-table-wrap"><table className="admin-table">
          <thead><tr><th>Customer</th><th>Status / roles</th><th>Joined</th><th>Wallet</th><th>Keys</th><th>Requests</th><th>Provider cost</th><th>Actions</th></tr></thead>
          <tbody>{result.data.map((user) => <tr key={user.id}>
            <td><strong className="admin-table-primary">{user.username}</strong><small>{user.email}{user.emailVerifiedAt ? " · verified" : " · unverified"}</small></td>
            <td><span className={`admin-status ${user.status === "ACTIVE" ? "admin-status--success" : user.status === "SUSPENDED" ? "admin-status--danger" : "admin-status--warning"}`}>{user.status}</span><small>{user.roles.map(({ role }) => role.name).join(", ") || "Customer"}</small></td>
            <td>{new Date(user.createdAt).toLocaleDateString("id-ID")}</td>
            <td className="admin-number-cell">{idr.format(Number(user.walletBalanceIdr))}</td>
            <td>{user.activeApiKeyCount}</td>
            <td>{user.recordedRequests.toLocaleString("id-ID")}</td>
            <td className="admin-number-cell">{idr.format(Number(user.providerCostIdr))}</td>
            <td><div className="admin-user-actions">
              {canManageUsers && <button type="button" disabled={Boolean(busy)} onClick={() => void updateStatus(user)} className="admin-table-action-button">{busy === `status:${user.id}` ? "Saving…" : user.status === "SUSPENDED" ? "Reactivate" : "Suspend"}</button>}
              {canManageWallets && <details className="admin-row-action"><summary><Wallet size={12} /> Wallet</summary>
                <form onSubmit={(event) => void adjustWallet(event, user)} className="admin-wallet-form">
                  <label>Amount in IDR<input name="amount" type="number" step="0.01" min="-900000000000" max="900000000000" required className="admin-input" placeholder="Positive or negative" /></label>
                  <label>Reason<input name="reason" minLength={8} maxLength={500} required className="admin-input" placeholder="Explain this ledger adjustment" /></label>
                  <button type="submit" disabled={Boolean(busy)} className="admin-button admin-button--primary">{busy === `wallet:${user.id}` ? "Recording…" : "Record adjustment"}</button>
                </form>
              </details>}
            </div></td>
          </tr>)}</tbody>
        </table></div>}
      </AdminPanel>
      {result && <div className="admin-pagination"><button type="button" className="admin-button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Previous</button><button type="button" className="admin-button" disabled={page >= pages || loading} onClick={() => setPage((value) => value + 1)}>Next</button></div>}
    </div>
  );
}
