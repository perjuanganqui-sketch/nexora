"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { AdminEmptyState, AdminFeedback, AdminPageHeader, AdminPanel } from "../../../components/admin-ui";
import { AdminProvider, apiRequest } from "../../../lib/api";

export default function AdminRoutingPage() {
  const [providers, setProviders] = useState<AdminProvider[]>([]);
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

  const models = providers.flatMap((provider) => provider.models.map((model) => ({ provider, model })));

  return (
    <div>
      <AdminPageHeader
        eyebrow="AI infrastructure"
        title="Model routing"
        description="Inspect the provider model mappings currently used by the gateway. Nexora does not yet expose independent routing rules or automatic failover."
        actions={<Link href="/admin/providers" className="admin-button">Provider settings <ArrowRight size={13} /></Link>}
      />
      <AdminFeedback error={error} />
      <div className="admin-metric-strip admin-metric-strip--three">
        <div className="admin-metric"><p className="admin-metric__label">Configured mappings</p><p className="admin-metric__value">{loading ? "—" : models.length}</p><p className="admin-metric__detail">Persisted provider models</p></div>
        <div className="admin-metric"><p className="admin-metric__label">Available mappings</p><p className="admin-metric__value">{loading ? "—" : models.filter(({ model }) => model.isAvailable && model.verifiedAt).length}</p><p className="admin-metric__detail">Verified and enabled</p></div>
        <div className="admin-metric"><p className="admin-metric__label">Independent rules</p><p className="admin-metric__value">Not configured</p><p className="admin-metric__detail">No route policies are stored</p></div>
      </div>
      <AdminPanel title="Gateway model mappings" description="Customer model IDs map to configured LiteLLM/provider model IDs">
        {loading ? <p role="status" className="admin-loading-line">Loading model mappings…</p> : !models.length ? (
          <AdminEmptyState title="No routing mappings" description="Add a provider model before it can be verified and exposed through the gateway." />
        ) : (
          <div className="admin-table-wrap"><table className="admin-table">
            <thead><tr><th>Customer model ID</th><th>Provider</th><th>Provider model ID</th><th>Gateway model ID</th><th>Availability</th><th>Verification</th></tr></thead>
            <tbody>{models.map(({ provider, model }) => <tr key={model.id}>
              <td><strong className="admin-table-primary">{model.name}</strong><small className="admin-mono">{model.modelId}</small></td>
              <td>{provider.name}</td>
              <td className="admin-mono">{model.providerModelId ?? "—"}</td>
              <td className="admin-mono">{model.gatewayModelId ?? "—"}</td>
              <td><span className={`admin-status ${model.isAvailable ? "admin-status--success" : "admin-status--neutral"}`}>{model.isAvailable ? "Enabled" : "Inactive"}</span></td>
              <td>{model.verifiedAt ? new Date(model.verifiedAt).toLocaleDateString("id-ID") : "Not verified"}</td>
            </tr>)}</tbody>
          </table></div>
        )}
      </AdminPanel>
    </div>
  );
}
