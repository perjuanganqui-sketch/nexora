"use client";

import { FormEvent, useEffect, useState } from "react";
import { Save } from "lucide-react";
import { apiRequest, AuthUser } from "../../../lib/api";

export default function AccountPage() {
  const [profile, setProfile] = useState<AuthUser | null>(null);
  const [username, setUsername] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiRequest<AuthUser>("/api/users/me")
      .then((result) => {
        setProfile(result);
        setUsername(result.username);
      })
      .catch((requestError: Error) => setError(requestError.message));
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const updated = await apiRequest<AuthUser>("/api/users/me", {
        method: "PATCH",
        body: { username }
      });
      setProfile(updated);
      setUsername(updated.username);
      setNotice("Username berhasil diperbarui.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Tidak dapat memperbarui profil.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="text-sm font-semibold text-brand-700">Pengaturan</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Akun</h1>
      {error && <p role="alert" className="mt-5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <section className="mt-7 max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <h2 className="font-semibold text-ink">Profil</h2>
        <form onSubmit={save} className="mt-5 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Username</span>
            <input required minLength={3} maxLength={30} pattern="[A-Za-z0-9_]+" value={username} onChange={(event) => setUsername(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Email</span>
            <input disabled value={profile?.email ?? ""} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500" />
          </label>
          <button disabled={busy || !profile} className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"><Save size={16} /> Simpan perubahan</button>
        </form>
      </section>
    </div>
  );
}
