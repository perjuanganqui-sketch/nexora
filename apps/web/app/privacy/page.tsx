import Link from "next/link";
import { SiteFooter } from "../../components/site-footer";
import { SiteHeader } from "../../components/site-header";

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto min-h-[70vh] max-w-3xl px-5 py-12 sm:px-8">
        <p className="text-sm font-bold uppercase tracking-[0.15em] text-brand-600">Legal</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-ink">Privacy Policy</h1>
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Dokumen ini masih draft dan perlu ditinjau secara hukum sebelum layanan dipakai secara komersial.</p>
        <div className="mt-8 space-y-6 text-sm leading-7 text-slate-600">
          <section><h2 className="font-semibold text-ink">Data akun</h2><p className="mt-2">Platform menyimpan username, email, hash password, sesi, dan data operasional yang diperlukan untuk menyediakan layanan.</p></section>
          <section><h2 className="font-semibold text-ink">Kredensial</h2><p className="mt-2">Password, session secret, API key pelanggan, serta secret provider tidak boleh dicatat ke log atau ditampilkan kembali setelah pembuatan.</p></section>
          <section><h2 className="font-semibold text-ink">Penggunaan data</h2><p className="mt-2">Data penggunaan AI hanya boleh dicatat untuk autentikasi, pengukuran, keamanan, dan penagihan sesuai konfigurasi produk yang diberlakukan.</p></section>
          <p>Rincian retensi, permintaan penghapusan, kontak privasi, dan subprosesor perlu dilengkapi sebelum peluncuran publik.</p>
        </div>
        <Link href="/auth/register" className="mt-8 inline-block text-sm font-semibold text-brand-700 underline">Kembali ke pendaftaran</Link>
      </main>
      <SiteFooter />
    </>
  );
}
