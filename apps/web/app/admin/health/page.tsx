"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { AdminEmptyState, AdminFeedback, AdminPageHeader, AdminPanel } from "../../../components/admin-ui";
import { AdminProvider, apiRequest } from "../../../lib/api";
import { PROVIDER_DIRECTORY } from "../../../lib/provider-directory";

export default function AdminHealthPage() {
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

  const integrated = PROVIDER_DIRECTORY.filter((entry) => entry.integrated);

  return (
    <div>
      <AdminPageHeader
        eyebrow="AI infrastructure"
        title="Health monitor"
        description="Provider health reflects the most recent explicit model verification. This view does not run background probes or claim real-time availability."
        actions={<Link href="/admin/providers" className="admin-button">Run a model test <ArrowRight size={13} /></Link>}
      />
      <AdminFeedback error={error} />
      <div className="admin-health-disclaimer"><ShieldCheck size={15} /><span>Testing sends a real request and may incur provider charges. Use Provider settings to run an explicit test.</span></div>
      <AdminPanel title="Integrated providers" description="Credential detection and verification timestamps from the backend">
        {loading ? <p role="status" className="admin-loading-line">Loading provider health records…</p> : !integrated.length ? (
          <AdminEmptyState title="No integrated providers" description="No provider adapters are available." />
        ) : <div className="admin-health-table">{integrated.map((entry) => {
          const provider = providers.find((item) => item.slug === entry.slug);
          const state = provider?.status === "CONNECTED"
            ? { label: "Verified", className: "admin-status--success" }
            : provider?.status === "DISABLED"
              ? { label: "Disabled", className: "admin-status--neutral" }
              : provider?.credentialConfigured
                ? { label: "Unverified", className: "admin-status--warning" }
                : { label: "Not configured", className: "admin-status--neutral" };
          return <div key={entry.slug} className="admin-health-row">
            <div className="admin-health-row__identity"><span className="admin-provider-monogram">{entry.name.slice(0, 1)}</span><div><strong>{entry.name}</strong><small>{provider?.models.length ?? 0} model records · {provider?.credentialConfigured ? "credential detected" : "no server credential detected"}</small></div></div>
            <div className="admin-health-row__state"><span className={`admin-status ${state.className}`}>{state.label}</span><small>{provider?.lastVerifiedAt ? `Verified ${new Date(provider.lastVerifiedAt).toLocaleString("id-ID")}` : "No successful verification recorded"}</small></div>
            <Link href={`/admin/providers#provider-${entry.slug}`} className="admin-table-action">Details <ArrowRight size={12} /></Link>
          </div>;
        })}</div>}
      </AdminPanel>
    </div>
  );
}
