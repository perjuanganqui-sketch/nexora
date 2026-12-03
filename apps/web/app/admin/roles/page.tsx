"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Search, ShieldCheck, UserPlus } from "lucide-react";
import { AdminEmptyState, AdminFeedback, AdminPageHeader, AdminPanel } from "../../../components/admin-ui";
import { AdminUser, apiRequest } from "../../../lib/api";

interface RoleRecord {
  id: string;
  name: string;
  description: string | null;
  permissions: Array<{ permission: { name: string } }>;
  _count: { users: number };
}

interface UserList {
  data: AdminUser[];
  page: number;
  limit: number;
  total: number;
}

export default function AdminRolesPage() {
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [roleName, setRoleName] = useState("SUPPORT");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadRoles = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [roleData, userData] = await Promise.all([
        apiRequest<RoleRecord[]>("/api/admin/roles"),
        apiRequest<UserList>(`/api/users?page=1&limit=25${search.trim() ? `&q=${encodeURIComponent(search.trim())}` : ""}`)
      ]);
      setRoles(roleData);
      setUsers(userData.data);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load roles.");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => { void loadRoles(); }, [loadRoles]);

  async function assign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const userId = String(new FormData(event.currentTarget).get("userId"));
    setBusy(userId);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/admin/users/${userId}/roles`, { method: "POST", body: { roleName } });
      setNotice(`${roleName} role assignment was saved.`);
      await loadRoles();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not assign role.");
    } finally {
      setBusy("");
    }
  }

  async function remove(user: AdminUser, role: string) {
    setBusy(user.id);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/admin/users/${user.id}/roles/${encodeURIComponent(role)}`, { method: "DELETE" });
      setNotice(`${role} role removed from ${user.username}.`);
      await loadRoles();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not remove role.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div>
      <AdminPageHeader eyebrow="System / access control" title="Admin users & roles" description="Manage predefined RBAC roles. The API remains authoritative for every permission check." />
      <AdminFeedback error={error} notice={notice} />
      {loading ? <p role="status" className="admin-loading-line">Loading access policy…</p> : (
        <>
          <AdminPanel title="Role permissions" description="Permission assignments currently stored in the database">
            {!roles.length ? <AdminEmptyState title="No admin roles found" description="Seed the predefined administrator roles before assigning access." /> : (
              <div className="admin-table-wrap"><table className="admin-table admin-role-table">
                <thead><tr><th>Role</th><th>Description</th><th>Assigned users</th><th>Permissions</th></tr></thead>
                <tbody>{roles.map((role) => <tr key={role.id}>
                  <td><strong className="admin-table-primary">{role.name}</strong></td>
                  <td>{role.description ?? "—"}</td><td>{role._count.users}</td>
                  <td><div className="admin-permission-list">{role.permissions.map(({ permission }) => <span key={permission.name}>{permission.name}</span>)}</div></td>
                </tr>)}</tbody>
              </table></div>
            )}
          </AdminPanel>
          <div className="admin-role-assignment">
            <AdminPanel title="Assign or remove a role" description="The last active Super Admin cannot be removed. Super Admin assignment is limited to an existing Super Admin.">
              <div className="admin-toolbar admin-role-toolbar">
                <label className="admin-control"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find an existing account" aria-label="Search accounts" /></label>
                <label className="admin-control"><span className="admin-sr-only">Select administrator role</span><select value={roleName} onChange={(event) => setRoleName(event.target.value)}>{roles.map((role) => <option key={role.id} value={role.name}>{role.name}</option>)}</select></label>
              </div>
              {!users.length ? <AdminEmptyState title="No matching accounts" description="Try a different search term." /> : (
                <div className="admin-table-wrap"><table className="admin-table admin-role-users-table">
                  <thead><tr><th>Account</th><th>Status</th><th>Current roles</th><th>Action</th></tr></thead>
                  <tbody>{users.map((user) => {
                    const assignedRoles = user.roles.map(({ role }) => role.name);
                    const hasSelectedRole = assignedRoles.includes(roleName);
                    return <tr key={user.id}>
                      <td><strong className="admin-table-primary">{user.username}</strong><small>{user.email}</small></td>
                      <td><span className={`admin-status ${user.status === "ACTIVE" ? "admin-status--success" : "admin-status--neutral"}`}>{user.status}</span></td>
                      <td>{assignedRoles.join(", ") || "No roles"}</td>
                      <td>{hasSelectedRole ? <button type="button" disabled={Boolean(busy)} onClick={() => void remove(user, roleName)} className="admin-table-action-button admin-table-action-button--danger">{busy === user.id ? "Saving…" : `Remove ${roleName}`}</button> : <form onSubmit={(event) => void assign(event)}><input type="hidden" name="userId" value={user.id} /><button type="submit" disabled={Boolean(busy)} className="admin-table-action-button"><UserPlus size={12} />{busy === user.id ? "Saving…" : `Assign ${roleName}`}</button></form>}</td>
                    </tr>;
                  })}</tbody>
                </table></div>
              )}
              <div className="admin-role-audit-note"><ShieldCheck size={14} />Role grants and changes are written to the administrative audit log.</div>
            </AdminPanel>
          </div>
        </>
      )}
    </div>
  );
}
