import Link from "next/link";
import { SiteFooter } from "../../components/site-footer";
import { SiteHeader } from "../../components/site-header";

export default function TermsPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto min-h-[70vh] max-w-3xl px-5 py-12 sm:px-8">
        <p className="text-sm font-bold uppercase tracking-[0.15em] text-brand-600">Legal</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-ink">Terms of Service</h1>
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Dokumen ini masih draft dan perlu ditinjau secara hukum sebelum layanan dipakai secara komersial.</p>
        <div className="mt-8 space-y-6 text-sm leading-7 text-slate-600">
          <section><h2 className="font-semibold text-ink">Penggunaan layanan</h2><p className="mt-2">Anda bertanggung jawab menjaga kredensial akun dan API key serta memastikan penggunaan layanan mematuhi hukum yang berlaku dan kebijakan penyedia model.</p></section>
          <section><h2 className="font-semibold text-ink">Biaya dan ketersediaan</h2><p className="mt-2">Harga, metode pembayaran, dan ketersediaan model mengikuti konfigurasi yang ditampilkan pada platform. Estimasi biaya bukan invoice final.</p></section>
          <section><h2 className="font-semibold text-ink">Keamanan akun</h2><p className="mt-2">Cabut API key yang dicurigai bocor. Nexora dapat membatasi akun untuk melindungi layanan dan pengguna.</p></section>
          <p>Dokumen ini bukan pengganti kontrak layanan atau nasihat hukum. Hubungi dukungan sebelum penggunaan produksi.</p>
        </div>
        <Link href="/auth/register" className="mt-8 inline-block text-sm font-semibold text-brand-700 underline">Kembali ke pendaftaran</Link>
      </main>
      <SiteFooter />
    </>
  );
}
