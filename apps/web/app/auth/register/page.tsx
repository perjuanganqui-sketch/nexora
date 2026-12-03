"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { apiRequest } from "../../../lib/api";
import { BrandLogo } from "../../../components/brand-logo";

interface RegisterResponse {
  message: string;
  verificationToken?: string;
}

export default function RegisterPage() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [token, setToken] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await apiRequest<RegisterResponse>("/api/auth/register", {
        method: "POST",
        body: { username, email, password, confirmPassword, termsAccepted, privacyAccepted }
      });
      setNotice(response.message);
      setToken(response.verificationToken ?? "");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Registrasi gagal.");
    } finally {
      setBusy(false);
    }
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await apiRequest<{ message: string }>("/api/auth/verify-email", {
        method: "POST",
        body: { token }
      });
      setNotice(response.message);
      setToken("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Verifikasi gagal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="hero-grid relative flex min-h-screen items-center justify-center px-5 py-10">
      <div className="nx-glow pointer-events-none absolute left-1/2 top-1/4 h-96 w-96 -translate-x-1/2" />
      <section className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
        <BrandLogo />
        <h1 className="mt-7 text-2xl font-bold text-ink">Buat akun Nexora</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Daftar untuk mengelola akun dan API key Anda.</p>
        {error && <p role="alert" className="mt-5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        {notice && <p role="status" className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
        {!notice || token ? (
          <form onSubmit={register} className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Username</span>
              <input autoComplete="username" required minLength={3} maxLength={30} pattern="[A-Za-z0-9_]+" value={username} onChange={(event) => setUsername(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Email</span>
              <input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500" />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Password</span>
                <input type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Ulangi password</span>
                <input type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500" />
              </label>
            </div>
            <label className="flex items-start gap-3 text-sm leading-5 text-slate-600">
              <input type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} className="mt-0.5 h-4 w-4 accent-brand-600" />
              <span>Saya menyetujui <Link href="/terms" className="font-medium text-brand-700 underline">Terms of Service</Link>.</span>
            </label>
            <label className="flex items-start gap-3 text-sm leading-5 text-slate-600">
              <input type="checkbox" checked={privacyAccepted} onChange={(event) => setPrivacyAccepted(event.target.checked)} className="mt-0.5 h-4 w-4 accent-brand-600" />
              <span>Saya menyetujui <Link href="/privacy" className="font-medium text-brand-700 underline">Privacy Policy</Link>.</span>
            </label>
            <button disabled={busy || !termsAccepted || !privacyAccepted} className="w-full rounded-lg bg-brand-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
              {busy ? "Memproses…" : "Buat akun"}
            </button>
          </form>
        ) : null}
        {token && (
          <form onSubmit={verify} className="mt-6 rounded-xl border border-brand-100 bg-brand-50 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-brand-800"><CheckCircle2 size={17} /> Verifikasi email</div>
            <p className="mt-2 text-xs leading-5 text-brand-800">Token ditampilkan di sini hanya pada development tanpa SMTP. Di production, token dikirim melalui email.</p>
            <label className="mt-3 block">
              <span className="mb-1.5 block text-xs font-medium text-brand-900">Token verifikasi</span>
              <input value={token} onChange={(event) => setToken(event.target.value)} required className="w-full rounded-lg border border-brand-200 bg-white px-3 py-2.5 font-mono text-xs outline-none focus:border-brand-600" />
            </label>
            <button disabled={busy} className="mt-3 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">Verifikasi email</button>
          </form>
        )}
        <p className="mt-6 text-center text-sm text-slate-600">Sudah punya akun? <Link href="/auth/login" className="font-semibold text-brand-700 hover:underline">Masuk</Link></p>
        <Link href="/" className="mt-5 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-ink"><ArrowLeft size={15} /> Beranda</Link>
      </section>
    </main>
  );
}
