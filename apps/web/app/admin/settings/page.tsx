"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../../../lib/api";
import { AdminEmptyState, AdminFeedback, AdminPageHeader, AdminPanel } from "../../../components/admin-ui";

interface SettingRecord { key: string; value: unknown; updatedAt: string }

function safeSettingStatus(value: unknown): { mode: string | null; payment: string | null } {
  if (typeof value !== "object" || value === null) return { mode: null, payment: null };
  const record = value as Record<string, unknown>;
  return {
    mode: typeof record.mode === "string" ? record.mode : null,
    payment: typeof record.payment === "string" ? record.payment : null
  };
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SettingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    apiRequest<SettingRecord[]>("/api/admin/settings")
      .then(setSettings)
      .catch((requestError: Error) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);
  return (
    <div>
      <AdminPageHeader eyebrow="System" title="Platform settings" description="Read-only service status and configuration readiness. Runtime secrets are never displayed." />
      <AdminFeedback error={error} />
      {loading ? <p role="status" className="admin-loading-line">Loading platform status…</p> : (
        <AdminPanel title="Platform status" description="Only explicitly allowlisted non-secret settings are returned">
          {settings.length === 0 ? <AdminEmptyState title="No platform status configured" description="No safe status record is currently available." /> : <div className="admin-setting-list">{settings.map((setting) => {
            const safe = safeSettingStatus(setting.value);
            return <article key={setting.key} className="admin-setting-row"><div><strong>{setting.key}</strong><small>Updated {new Date(setting.updatedAt).toLocaleString("id-ID")}</small></div><div className="admin-setting-values">{safe.mode && <span>Mode: {safe.mode}</span>}{safe.payment && <span className={safe.payment.toLowerCase() === "not_implemented" ? "is-warning" : ""}>Payments: {safe.payment}</span>}{!safe.mode && !safe.payment && <small>No allowlisted status fields are available.</small>}</div></article>;
          })}</div>}
          <p className="admin-setting-note">Provider keys, database URLs, session secrets, and service credentials are not exposed. Payment and runtime setting mutations are intentionally unavailable.</p>
        </AdminPanel>
      )}
    </div>
  );
}
