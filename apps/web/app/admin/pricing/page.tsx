"use client";

import { FormEvent, Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { CircleAlert, History, Percent, Save, X } from "lucide-react";
import { AdminModel, AdminProvider, AdminPrice, apiRequest } from "../../../lib/api";
import { useAdminAccess } from "../../../components/admin-shell";
import { AdminEmptyState, AdminFeedback, AdminPageHeader, AdminPanel } from "../../../components/admin-ui";

type PricingMode = AdminPrice["pricingMode"];

const idr = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 4 });

function priceForPreview(
  mode: PricingMode,
  inputCost: number,
  outputCost: number,
  markup: number,
  fixedInput: number,
  fixedOutput: number,
  customInput: number,
  customOutput: number
) {
  if (mode === "FIXED_MARKUP") return { input: inputCost + fixedInput, output: outputCost + fixedOutput };
  if (mode === "CUSTOM") return { input: customInput, output: customOutput };
  return { input: inputCost * (1 + markup / 100), output: outputCost * (1 + markup / 100) };
}

function PricingEditor({
  model,
  providerSlug,
  onSaved,
  onCancel
}: {
  model: AdminModel;
  providerSlug: string;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [mode, setMode] = useState<PricingMode>(model.price?.pricingMode ?? "PERCENTAGE");
  const [inputCost, setInputCost] = useState(model.price?.providerInputPerMillion ?? "");
  const [outputCost, setOutputCost] = useState(model.price?.providerOutputPerMillion ?? "");
  const [markup, setMarkup] = useState(model.price?.markupPercent ?? "");
  const [fixedInput, setFixedInput] = useState(model.price?.fixedMarkupInputPerMillion ?? "");
  const [fixedOutput, setFixedOutput] = useState(model.price?.fixedMarkupOutputPerMillion ?? "");
  const [customInput, setCustomInput] = useState(model.price?.inputPerMillion ?? "");
  const [customOutput, setCustomOutput] = useState(model.price?.outputPerMillion ?? "");
  const [minimum, setMinimum] = useState(model.price?.minimumMarginPercent ?? "0");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const preview = priceForPreview(
    mode,
    Number(inputCost),
    Number(outputCost),
    Number(markup),
    Number(fixedInput),
    Number(fixedOutput),
    Number(customInput),
    Number(customOutput)
  );

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await apiRequest(`/api/admin/providers/${providerSlug}/models/${encodeURIComponent(model.modelId)}`, {
        method: "PATCH",
        body: {
          providerInputCostPerMillion: Number(inputCost),
          providerOutputCostPerMillion: Number(outputCost),
          pricingMode: mode,
          ...(mode === "PERCENTAGE" ? { markupPercent: Number(markup) } : {}),
          ...(mode === "FIXED_MARKUP" ? {
            fixedMarkupInputPerMillion: Number(fixedInput),
            fixedMarkupOutputPerMillion: Number(fixedOutput)
          } : {}),
          ...(mode === "CUSTOM" ? {
            customInputPerMillion: Number(customInput),
            customOutputPerMillion: Number(customOutput)
          } : {}),
          minimumMarginPercent: Number(minimum)
        }
      });
      onSaved();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not save pricing.");
    } finally {
      setSaving(false);
    }
  }

  const fieldClass = "admin-input mt-1";
  return (
    <form onSubmit={(event) => void save(event)} className="space-y-4 border-t border-slate-800 bg-slate-950/60 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">Price simulation · {model.name}</h3>
          <p className="mt-1 text-xs text-slate-500">A new price version is added; previous versions remain in the history.</p>
        </div>
        <button type="button" aria-label="Close pricing editor" onClick={onCancel} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800"><X size={16} /></button>
      </div>
      {error && <p role="alert" className="flex items-center gap-2 rounded-lg border border-rose-400/20 bg-rose-400/10 p-3 text-xs text-rose-200"><CircleAlert size={14} />{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="text-xs text-slate-400">Provider input cost / 1M (IDR)<input type="number" min="0" max="900000000" step="any" required value={inputCost} onChange={(event) => setInputCost(event.target.value)} className={fieldClass} /></label>
        <label className="text-xs text-slate-400">Provider output cost / 1M (IDR)<input type="number" min="0" max="900000000" step="any" required value={outputCost} onChange={(event) => setOutputCost(event.target.value)} className={fieldClass} /></label>
        <label className="text-xs text-slate-400">Pricing method<select value={mode} onChange={(event) => setMode(event.target.value as PricingMode)} className={fieldClass}><option value="PERCENTAGE">Percentage markup</option><option value="FIXED_MARKUP">Fixed markup</option><option value="CUSTOM">Custom selling price</option></select></label>
        {mode === "PERCENTAGE" && <label className="text-xs text-slate-400">Markup (%)<input type="number" min="0" max="1000" step="any" required value={markup} onChange={(event) => setMarkup(event.target.value)} className={fieldClass} /></label>}
        {mode === "FIXED_MARKUP" && <>
          <label className="text-xs text-slate-400">Fixed input markup / 1M (IDR)<input type="number" min="0" step="any" required value={fixedInput} onChange={(event) => setFixedInput(event.target.value)} className={fieldClass} /></label>
          <label className="text-xs text-slate-400">Fixed output markup / 1M (IDR)<input type="number" min="0" step="any" required value={fixedOutput} onChange={(event) => setFixedOutput(event.target.value)} className={fieldClass} /></label>
        </>}
        {mode === "CUSTOM" && <>
          <label className="text-xs text-slate-400">Custom input selling price / 1M<input type="number" min="0" step="any" required value={customInput} onChange={(event) => setCustomInput(event.target.value)} className={fieldClass} /></label>
          <label className="text-xs text-slate-400">Custom output selling price / 1M<input type="number" min="0" step="any" required value={customOutput} onChange={(event) => setCustomOutput(event.target.value)} className={fieldClass} /></label>
        </>}
        <label className="text-xs text-slate-400">Minimum margin (%)<input type="number" min="0" max="1000" step="any" required value={minimum} onChange={(event) => setMinimum(event.target.value)} className={fieldClass} /></label>
      </div>
      <div className="grid gap-3 rounded-xl border border-blue-400/15 bg-blue-500/5 p-4 sm:grid-cols-2">
        <div><p className="text-xs text-slate-400">Simulated customer input price</p><p className="mt-1 font-semibold text-slate-100">{idr.format(preview.input)} / 1M</p></div>
        <div><p className="text-xs text-slate-400">Simulated customer output price</p><p className="mt-1 font-semibold text-slate-100">{idr.format(preview.output)} / 1M</p></div>
        <p className="text-[11px] leading-5 text-slate-500 sm:col-span-2">Preview is indicative; the backend calculates prices with decimal precision and rejects changes below the minimum margin.</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] text-slate-500">Price changes are audited with the acting admin and retained as history.</p>
        <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"><Save size={14} />{saving ? "Saving…" : "Save price version"}</button>
      </div>
    </form>
  );
}

export default function AdminPricingPage() {
  const access = useAdminAccess();
  const canManagePricing = access?.can("pricing.manage") ?? false;
  const canManageProviderModels = access?.can("providers.manage") ?? false;
  const [providers, setProviders] = useState<AdminProvider[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [editModel, setEditModel] = useState<string | null>(null);
  const [bulkMarkup, setBulkMarkup] = useState("");
  const [bulkMinimum, setBulkMinimum] = useState("0");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [historyModel, setHistoryModel] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setProviders(await apiRequest<AdminProvider[]>("/api/admin/providers"));
      setSelected([]);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load prices.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const models = useMemo(
    () => providers.flatMap((provider) => provider.models.map((model) => ({ model, provider }))),
    [providers]
  );

  function toggleSelected(modelId: string) {
    setSelected((current) => current.includes(modelId) ? current.filter((value) => value !== modelId) : [...current, modelId]);
  }

  async function applyBulk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await apiRequest<{ updated: Array<{ modelId: string }> }>("/api/admin/pricing/bulk", {
        method: "PATCH",
        body: { modelIds: selected, markupPercent: Number(bulkMarkup), minimumMarginPercent: Number(bulkMinimum) }
      });
      setNotice(`Updated ${result.updated.length} model price records in one transaction.`);
      await reload();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Bulk pricing update failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <AdminPageHeader eyebrow="AI infrastructure" title="Pricing management" description="Manage provider costs, customer token rates, and pricing history. A price spread is not actual revenue or gross profit." />
      <AdminFeedback error={error} notice={notice} />
      <AdminPanel title="Bulk percentage update" description="Selected models are updated atomically; recorded provider costs are preserved.">
        <form onSubmit={(event) => void applyBulk(event)} className="admin-pricing-bulk">
          <label className="admin-control">Markup %<input type="number" min="0" max="1000" step="any" required value={bulkMarkup} onChange={(event) => setBulkMarkup(event.target.value)} placeholder="e.g. 25" /></label>
          <label className="admin-control">Minimum margin %<input type="number" min="0" max="1000" step="any" required value={bulkMinimum} onChange={(event) => setBulkMinimum(event.target.value)} /></label>
          <span className="admin-toolbar__spacer" />
          {canManagePricing && <button type="submit" disabled={!selected.length || busy} className="admin-button admin-button--primary"><Percent size={13} />{busy ? "Applying…" : `Apply to ${selected.length}`}</button>}
        </form>
      </AdminPanel>
      <div className="admin-pricing-history-note"><History size={13} />Price changes retain historical versions and the acting admin.</div>
      <AdminPanel title="Model prices" description="Provider cost and customer price per one million tokens · IDR">
        {loading ? <p role="status" className="admin-loading-line">Loading pricing records…</p> : !models.length ? (
          <AdminEmptyState title="No pricing records" description="Add a configured provider model and enter its actual rates to begin managing prices." />
        ) : <div className="admin-table-wrap"><table className="admin-table admin-pricing-table">
          <thead><tr><th>Select</th><th>Model</th><th>Provider input</th><th>Customer input</th><th>Provider output</th><th>Customer output</th><th>Markup</th><th>Availability</th><th>Actions</th></tr></thead>
          <tbody>{models.map(({ model, provider }) => {
            const eligible = Boolean(model.price?.providerInputPerMillion != null && model.price.providerOutputPerMillion != null);
            return <Fragment key={model.id}>
              <tr>
                <td><input type="checkbox" aria-label={`Select ${model.name} for bulk pricing`} disabled={!eligible || !canManagePricing} checked={selected.includes(model.modelId)} onChange={() => toggleSelected(model.modelId)} /></td>
                <td><strong className="admin-table-primary">{model.name}</strong><small>{provider.name} · {model.modelId}</small></td>
                <td className="admin-number-cell">{model.price?.providerInputPerMillion == null ? "—" : idr.format(Number(model.price.providerInputPerMillion))}</td>
                <td className="admin-number-cell">{model.price ? idr.format(Number(model.price.inputPerMillion)) : "—"}</td>
                <td className="admin-number-cell">{model.price?.providerOutputPerMillion == null ? "—" : idr.format(Number(model.price.providerOutputPerMillion))}</td>
                <td className="admin-number-cell">{model.price ? idr.format(Number(model.price.outputPerMillion)) : "—"}</td>
                <td>{model.price ? `${model.price.markupPercent}%` : "—"}</td>
                <td><span className={`admin-status ${model.isAvailable ? "admin-status--success" : "admin-status--neutral"}`}>{model.isAvailable ? "Available" : "Inactive"}</span></td>
                <td><div className="admin-pricing-actions">
                  {canManagePricing && canManageProviderModels && <button type="button" className="admin-table-action-button" onClick={() => setEditModel(editModel === model.modelId ? null : model.modelId)}>{editModel === model.modelId ? "Close" : "Edit"}</button>}
                  {model.pricingHistory.length > 0 && <button type="button" className="admin-table-action-button" onClick={() => setHistoryModel(historyModel === model.modelId ? null : model.modelId)}>{historyModel === model.modelId ? "Hide history" : `History (${model.pricingHistory.length})`}</button>}
                </div></td>
              </tr>
              {editModel === model.modelId && <tr><td colSpan={9} className="admin-pricing-expanded"><PricingEditor key={model.modelId} model={model} providerSlug={provider.slug} onCancel={() => setEditModel(null)} onSaved={async () => { setEditModel(null); setNotice(`Pricing history for ${model.modelId} was updated.`); await reload(); }} /></td></tr>}
              {historyModel === model.modelId && model.pricingHistory.length > 0 && <tr><td colSpan={9} className="admin-pricing-expanded"><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Effective</th><th>Method</th><th>Input cost → sell</th><th>Output cost → sell</th><th>Markup / margin</th><th>Recorded by</th></tr></thead><tbody>{model.pricingHistory.map((version) => <tr key={version.id}>
                <td>{new Date(version.effectiveAt).toLocaleString("id-ID")}</td><td>{version.pricingMode.replace("_", " ")}</td>
                <td>{version.providerInputPerMillion == null ? "—" : `${idr.format(Number(version.providerInputPerMillion))} → ${idr.format(Number(version.inputPerMillion))}`}</td>
                <td>{version.providerOutputPerMillion == null ? "—" : `${idr.format(Number(version.providerOutputPerMillion))} → ${idr.format(Number(version.outputPerMillion))}`}</td>
                <td>{version.pricingMode === "PERCENTAGE" ? `${version.markupPercent}%` : `${version.minimumMarginPercent}% min`}</td><td>{version.createdBy?.username ?? "Legacy record"}</td>
              </tr>)}</tbody></table></div></td></tr>}
            </Fragment>;
          })}</tbody>
        </table></div>}
      </AdminPanel>
    </div>
  );
}
