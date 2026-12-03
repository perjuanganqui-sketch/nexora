"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Copy, KeyRound, Plus, RefreshCw, ShieldAlert, Trash2 } from "lucide-react";
import { apiRequest } from "../../../lib/api";

interface ApiKeyRecord {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
  dailyRequestLimit: number | null;
  monthlyBudgetIdr: string | null;
}

interface CreatedKey {
  key: ApiKeyRecord;
  secret: string;
}

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKeyRecord[]>([]);
  const [name, setName] = useState("");
  const [secret, setSecret] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadKeys = useCallback(async () => {
    setLoading(true);
    try {
      setKeys(await apiRequest<ApiKeyRecord[]>("/api/api-keys"));
      setError("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Tidak dapat memuat API key.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadKeys(); }, [loadKeys]);

  async function createKey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const created = await apiRequest<CreatedKey>("/api/api-keys", {
        method: "POST",
        body: { name }
      });
      setSecret(created.secret);
      setName("");
      setNotice("API key dibuat. Simpan secret ini sekarang—secret tidak dapat ditampilkan kembali.");
      await loadKeys();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Gagal membuat API key.");
    } finally {
      setBusy(false);
    }
  }

  async function revoke(id: string) {
    if (!window.confirm("Cabut API key ini? Request berikutnya dengan key tersebut akan ditolak.")) return;
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/api/api-keys/${id}`, { method: "DELETE" });
      setNotice("API key berhasil dicabut.");
      await loadKeys();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Gagal mencabut API key.");
    } finally {
      setBusy(false);
    }
  }

  async function rotate(id: string) {
    if (!window.confirm("Rotasi key akan langsung mencabut key lama. Lanjutkan?")) return;
    setBusy(true);
    setError("");
    try {
      const rotated = await apiRequest<CreatedKey>(`/api/api-keys/${id}/rotate`, { method: "POST" });
      setSecret(rotated.secret);
      setNotice("Key dirotasi. Simpan secret baru sekarang; key lama sudah dicabut.");
      await loadKeys();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Gagal merotasi API key.");
    } finally {
      setBusy(false);
    }
  }

  async function copySecret() {
    try {
      await navigator.clipboard.writeText(secret);
      setNotice("Secret disalin ke clipboard.");
    } catch {
      setError("Clipboard tidak tersedia. Salin secret secara manual.");
    }
  }

  return (
    <div>
      <p className="text-sm font-semibold text-brand-700">Akses developer</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">API Keys</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Buat dan cabut key untuk akun Anda. Simpan secret saat dibuat; Nexora hanya menyimpan hash-nya.</p>

      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}

      {secret && (
        <section className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-5" aria-label="Secret API key baru">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 shrink-0 text-amber-700" size={19} />
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold text-amber-950">Secret ditampilkan satu kali</h2>
              <p className="mt-1 text-sm leading-5 text-amber-900">Jangan bagikan key ini atau letakkan di frontend, URL, atau log.</p>
              <code className="mt-3 block break-all rounded-lg border border-amber-200 bg-white p-3 text-xs text-ink">{secret}</code>
              <button onClick={copySecret} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-amber-900 px-3 py-2 text-sm font-semibold text-white"><Copy size={15} /> Salin secret</button>
            </div>
            <button onClick={() => setSecret("")} aria-label="Tutup secret" className="rounded-md px-2 py-1 text-amber-900 hover:bg-amber-100">Tutup</button>
          </div>
        </section>
      )}

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="font-semibold text-ink">Buat API key</h2>
        <form onSubmit={createKey} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <label className="flex-1">
            <span className="sr-only">Nama API key</span>
            <input required minLength={1} maxLength={64} value={name} onChange={(event) => setName(event.target.value)} placeholder="Contoh: Backend production" className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500" />
          </label>
          <button disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"><Plus size={16} /> Buat key</button>
        </form>
      </section>

      <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2"><KeyRound size={17} className="text-brand-700" /><h2 className="font-semibold text-ink">Key Anda</h2></div>
          <button onClick={() => void loadKeys()} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Muat ulang key"><RefreshCw size={16} /></button>
        </div>
        {loading ? (
          <p role="status" className="p-6 text-sm text-slate-500">Memuat API key…</p>
        ) : keys.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">Belum ada API key.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {keys.map((key) => (
              <li key={key.id} className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{key.name}</p>
                  <p className="mt-1 font-mono text-xs text-slate-500">{key.prefix}••••••••</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Dibuat {new Date(key.createdAt).toLocaleDateString("id-ID")}
                    {key.dailyRequestLimit ? ` · ${key.dailyRequestLimit} request/hari` : ""}
                    {key.revokedAt ? " · Dicabut" : ""}
                  </p>
                </div>
                {!key.revokedAt && (
                  <div className="flex gap-2">
                    <button disabled={busy} onClick={() => void rotate(key.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"><RefreshCw size={14} /> Rotasi</button>
                    <button disabled={busy} onClick={() => void revoke(key.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"><Trash2 size={14} /> Cabut</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
