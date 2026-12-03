"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { apiRequest } from "../../../lib/api";
import { BrandLogo } from "../../../components/brand-logo";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await apiRequest<{ message: string; resetToken?: string }>("/api/auth/forgot-password", {
        method: "POST",
        body: { email }
      });
      setNotice(result.message);
      setToken(result.resetToken ?? "");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Permintaan gagal.");
    } finally {
      setBusy(false);
    }
  }

  async function reset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("password") ?? "");
    const confirmPassword = String(form.get("confirmPassword") ?? "");
    setBusy(true);
    setError("");
    try {
      const result = await apiRequest<{ message: string }>("/api/auth/reset-password", {
        method: "POST",
        body: { token, newPassword, confirmPassword }
      });
      setNotice(result.message);
      setToken("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Reset password gagal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="hero-grid relative flex min-h-screen items-center justify-center px-5 py-10">
      <div className="nx-glow pointer-events-none absolute left-1/2 top-1/4 h-96 w-96 -translate-x-1/2" />
      <section className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
        <BrandLogo />
        <h1 className="mt-7 text-2xl font-bold text-ink">Reset password</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Kami akan mengirim token reset ke email akun.</p>
        {notice && <p role="status" className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
        {error && <p role="alert" className="mt-5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        <form onSubmit={submit} className="mt-6 space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Email akun</span>
            <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500" />
          </label>
          <button disabled={busy} className="w-full rounded-lg bg-brand-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Memproses…" : "Kirim instruksi"}</button>
        </form>
        {token && (
          <form onSubmit={reset} className="mt-6 space-y-3 rounded-xl border border-brand-100 bg-brand-50 p-4">
            <p className="text-xs leading-5 text-brand-800">Token ditampilkan hanya pada development tanpa SMTP; di production token dikirim melalui email.</p>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-brand-900">Password baru</span>
              <input name="password" type="password" minLength={12} maxLength={128} autoComplete="new-password" required className="w-full rounded-lg border border-brand-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-600" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-brand-900">Ulangi password</span>
              <input name="confirmPassword" type="password" minLength={12} maxLength={128} autoComplete="new-password" required className="w-full rounded-lg border border-brand-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-600" />
            </label>
            <button disabled={busy} className="w-full rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">Simpan password baru</button>
          </form>
        )}
        <Link href="/auth/login" className="mt-6 inline-block text-sm font-semibold text-brand-700 hover:underline">Kembali ke login</Link>
      </section>
    </main>
  );
}
