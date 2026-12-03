"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Clock3, ShieldCheck } from "lucide-react";
import { AdminFeedback, AdminMetric, AdminPageHeader, AdminPanel, AdminEmptyState } from "../../components/admin-ui";
import { AdminOverview, AdminProvider, apiRequest } from "../../lib/api";

const number = new Intl.NumberFormat("id-ID");
const idr = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const ranges = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "custom", label: "Custom" }
] as const;

interface ActivityEvent {
  id: string;
  action: string;
  entity: string;
  createdAt: string;
  actor: { username: string } | null;
}

interface ActivityResponse {
  data: ActivityEvent[];
}

function TrendChart({
  values,
  metric,
  color,
  format,
  periodReady = true
}: {
  values: number[];
  metric: string;
  color: string;
  format: (value: number) => string;
  periodReady?: boolean;
}) {
  if (!values.length) {
    return <AdminEmptyState title={periodReady ? "No activity recorded" : "Choose a reporting range"} description={periodReady ? "There are no successful completion records for this period." : "Select both start and end dates to load a custom period."} />;
  }
  const width = 720;
  const height = 152;
  const inset = 12;
  const max = Math.max(1, ...values);
  const points = values.map((value, index) => {
    const x = inset + (values.length === 1 ? 0 : (index / (values.length - 1)) * (width - inset * 2));
    const y = height - inset - (value / max) * (height - inset * 2);
    return `${x},${y}`;
  }).join(" ");
  const last = values[values.length - 1];
  return (
    <div className="admin-chart">
      <div className="admin-chart__summary"><span>{metric}</span><strong>{format(last)}</strong></div>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${metric} trend`} className="admin-chart__svg" preserveAspectRatio="none">
        {[0.25, 0.5, 0.75].map((line) => <line key={line} x1={0} x2={width} y1={height * line} y2={height * line} className="admin-chart__grid" />)}
        <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {values.map((value, index) => {
          const x = inset + (values.length === 1 ? 0 : (index / (values.length - 1)) * (width - inset * 2));
          const y = height - inset - (value / max) * (height - inset * 2);
          return <circle key={`${index}-${value}`} cx={x} cy={y} r={values.length > 32 ? 1.5 : 2.5} fill={color} />;
        })}
      </svg>
      <div className="admin-chart__axis"><span>{values.length} daily points</span><span>{format(Math.max(...values))} peak</span></div>
    </div>
  );
}

export default function AdminOverviewPage() {
  const [range, setRange] = useState<string>("30d");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [providers, setProviders] = useState<AdminProvider[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const query = useMemo(() => {
    if (range === "custom") {
      return from && to ? `from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}` : "";
    }
    return `range=${range}`;
  }, [from, range, to]);

  useEffect(() => {
    if (!query) {
      setOverview(null);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError("");
    Promise.all([
      apiRequest<AdminOverview>(`/api/admin/overview?${query}`),
      apiRequest<AdminProvider[]>("/api/admin/providers"),
      apiRequest<ActivityResponse>("/api/admin/audit-logs?range=7d&page=1&limit=6")
    ]).then(([nextOverview, nextProviders, recentActivity]) => {
      if (!active) return;
      setOverview(nextOverview);
      setProviders(nextProviders);
      setActivity(recentActivity.data);
    }).catch((requestError: Error) => {
      if (active) setError(requestError.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [query]);

  const summary = overview?.summary;
  const totalTokens = (summary?.inputTokens ?? 0) + (summary?.outputTokens ?? 0);
  const trends = overview?.trends ?? [];
  const sortedModels = [...(overview?.topModels ?? [])].sort((a, b) => b.requests - a.requests);
  const totalModelRequests = sortedModels.reduce((total, model) => total + model.requests, 0);
  const periodReady = Boolean(query);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Workspace / Operations"
        title="Overview"
        description="Live platform activity and provider operations. Financial figures distinguish recorded provider cost from customer funds."
        actions={
          <label className="admin-control">
            <span className="admin-sr-only">Reporting period</span>
            <select value={range} onChange={(event) => setRange(event.target.value)} aria-label="Reporting period">
              {ranges.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
        }
      />
      {range === "custom" && (
        <div className="admin-toolbar admin-toolbar--dates">
          <label className="admin-control">From<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label>
          <label className="admin-control">To<input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label>
        </div>
      )}
      <AdminFeedback error={error} />

      <section aria-label="Platform key performance indicators" className="admin-metric-strip">
        <AdminMetric label="API requests" value={loading || !periodReady ? "—" : number.format(summary?.requestCount ?? 0)} detail="Successful completions" />
        <AdminMetric label="Tokens processed" value={loading || !periodReady ? "—" : number.format(totalTokens)} detail={`${number.format(summary?.inputTokens ?? 0)} input · ${number.format(summary?.outputTokens ?? 0)} output`} />
        <AdminMetric label="Provider cost" value={loading || !periodReady ? "—" : idr.format(Number(summary?.providerCostIdr ?? 0))} detail="Recorded cost, not revenue" />
        <AdminMetric label="Active models" value={loading || !periodReady ? "—" : number.format(summary?.activeModels ?? 0)} detail={`${number.format(summary?.activeProviders ?? 0)} active providers`} />
      </section>

      <div className="admin-overview-grid admin-overview-grid--charts">
        <AdminPanel title="Request volume" description="Successful completion requests per day" className="admin-overview-panel">
          <TrendChart values={trends.map((item) => item.requests)} metric="Requests" color="#69a2ff" format={number.format} periodReady={periodReady} />
        </AdminPanel>
        <AdminPanel title="Provider cost" description="Recorded cost per day · IDR" className="admin-overview-panel">
          <TrendChart values={trends.map((item) => Number(item.providerCostIdr))} metric="Cost" color="#67c6a2" format={(value) => idr.format(value)} periodReady={periodReady} />
        </AdminPanel>
      </div>

      <div className="admin-overview-grid admin-overview-grid--details">
        <AdminPanel
          title="Model usage"
          description="Share of successful API requests in the selected period"
          actions={<Link href="/admin/models" className="admin-text-link">Catalog <ArrowRight size={13} /></Link>}
        >
          {!sortedModels.length ? <AdminEmptyState title="No model activity" description="No successful requests have been recorded for this period." /> : (
            <div className="admin-distribution">
              {sortedModels.slice(0, 6).map((model) => {
                const share = totalModelRequests ? (model.requests / totalModelRequests) * 100 : 0;
                return (
                  <div className="admin-distribution__row" key={model.modelId}>
                    <div className="admin-distribution__label">
                      <div><strong>{model.name}</strong><small>{model.provider} · {model.modelId}</small></div>
                      <span>{number.format(model.requests)}</span>
                    </div>
                    <div className="admin-distribution__track"><span style={{ width: `${share}%` }} /></div>
                  </div>
                );
              })}
            </div>
          )}
        </AdminPanel>

        <AdminPanel title="Provider health" description="Last recorded verification; no background probe is implied">
          {!providers.length ? <AdminEmptyState title="No provider records" description="Provider configuration has not been seeded." /> : (
            <div className="admin-health-list">
              {providers.map((provider) => {
                const status = provider.status === "CONNECTED"
                  ? ["Healthy", "success"]
                  : provider.status === "DISABLED"
                    ? ["Disabled", "neutral"]
                    : provider.credentialConfigured
                      ? ["Unverified", "warning"]
                      : ["Not configured", "neutral"];
                return (
                  <div key={provider.slug} className="admin-health-row">
                    <div><strong>{provider.name}</strong><small>{provider.models.length} configured models</small></div>
                    <div className="admin-health-row__state">
                      <span className={`admin-status admin-status--${status[1]}`}>{status[0]}</span>
                      <small>{provider.lastVerifiedAt ? new Date(provider.lastVerifiedAt).toLocaleDateString("id-ID") : "Never tested"}</small>
                    </div>
                  </div>
                );
              })}
              <Link href="/admin/health" className="admin-inline-link">Open health monitor <ArrowRight size={13} /></Link>
            </div>
          )}
        </AdminPanel>
      </div>

      <div className="admin-overview-grid admin-overview-grid--details admin-overview-grid--bottom">
        <AdminPanel title="Recent administrative activity" description="Latest recorded events from the past seven days">
          {!activity.length ? <AdminEmptyState title="No recent events" description="Administrative changes will appear here after they are recorded." /> : (
            <div className="admin-activity-list">
              {activity.map((event) => (
                <div key={event.id} className="admin-activity-row">
                  <span className="admin-activity-row__marker" />
                  <div><strong>{event.action.split(".").join(" ")}</strong><small>{event.actor?.username ?? "System"} · {event.entity}</small></div>
                  <time>{new Date(event.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}</time>
                </div>
              ))}
              <Link href="/admin/audit-logs" className="admin-inline-link">View audit log <ArrowRight size={13} /></Link>
            </div>
          )}
        </AdminPanel>
        <AdminPanel title="Financial reporting" description="Billing readiness and customer liabilities">
          <div className="admin-finance-note">
            <div className="admin-finance-note__icon"><ShieldCheck size={16} /></div>
            <div><strong>Revenue and gross profit are not tracked</strong><p>Customer usage is not deducted from wallets. Provider cost is recorded separately; deposits remain customer funds.</p></div>
          </div>
          <div className="admin-finance-facts">
            <div><span>Wallet liability</span><strong>{loading ? "—" : idr.format(Number(summary?.customerWalletLiabilityIdr ?? 0))}</strong></div>
            <div><span>Paid deposits</span><strong>{loading ? "—" : idr.format(Number(summary?.paidCustomerDepositsIdr ?? 0))}</strong></div>
            <div><span>Average latency</span><strong>{summary?.averageLatencyMs == null ? "—" : `${Math.round(summary.averageLatencyMs)} ms`}</strong></div>
          </div>
          <Link href="/admin/transactions" className="admin-inline-link">Review financial records <ArrowRight size={13} /></Link>
        </AdminPanel>
      </div>
      {overview && <p className="admin-data-footnote"><Clock3 size={12} /> Period: {new Date(overview.period.from).toLocaleDateString("id-ID")} – {new Date(overview.period.to).toLocaleDateString("id-ID")}</p>}
    </div>
  );
}
