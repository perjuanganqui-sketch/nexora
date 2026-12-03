"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, KeyRound } from "lucide-react";
import { apiRequest } from "../../../lib/api";
import { BrandLogo } from "../../../components/brand-logo";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiRequest("/api/auth/login", { method: "POST", body: { email, password } });
      router.push("/dashboard");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Tidak dapat masuk.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="hero-grid relative flex min-h-screen items-center justify-center px-5 py-10">
      <div className="nx-glow pointer-events-none absolute left-1/2 top-1/4 h-96 w-96 -translate-x-1/2" />
      <section className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
        <BrandLogo />
        <div className="mt-8 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><KeyRound size={20} /></div>
        <h1 className="mt-5 text-2xl font-bold text-ink">Masuk ke akun</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Gunakan email yang sudah diverifikasi.</p>
        {error && <p role="alert" className="mt-5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Email</span>
            <input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Password</span>
            <input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500" />
          </label>
          <div className="text-right">
            <Link href="/auth/forgot-password" className="text-sm font-medium text-brand-700 hover:underline">Lupa password?</Link>
          </div>
          <button disabled={busy} className="w-full rounded-lg bg-brand-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
            {busy ? "Memproses…" : "Masuk"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-600">Belum punya akun? <Link href="/auth/register" className="font-semibold text-brand-700 hover:underline">Daftar</Link></p>
        <Link href="/" className="mt-6 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-ink"><ArrowLeft size={15} /> Kembali ke beranda</Link>
      </section>
    </main>
  );
}
