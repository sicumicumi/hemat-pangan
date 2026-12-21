import Link from 'next/link';
import {
  ArrowRight,
  Award,
  ChevronRight,
  Clock,
  Cloud,
  Flame,
  Leaf,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { getDashboardSummary } from '@/lib/data';
import { formatKg, formatRupiah } from '@/lib/format';
import { GroceryBagIllustration } from '@/components/GroceryBagIllustration';
import { ItemCard } from '@/components/ItemCard';
import { ResetDemoButton } from '@/components/ResetDemoButton';

export const dynamic = 'force-dynamic';

export default async function BerandaPage() {
  const summary = await getDashboardSummary();
  const topItems = summary.items.filter((it) => it.status === 'aktif').slice(0, 4);

  const badgeProgress = summary.nextBadge
    ? Math.min(100, Math.round((summary.savedKg / summary.nextBadge.minKg) * 100))
    : 100;

  return (
    <div className="space-y-7">
      {/* Hero Card — Mint green sesuai referensi Figma */}
      <section className="relative overflow-hidden rounded-card-lg bg-hp-primary-light border border-hp-safe-border/70 p-5 sm:p-7">
        <div className="relative z-10 max-w-md">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-hp-critical mb-2">
            <Clock className="w-3.5 h-3.5" strokeWidth={2.5} />
            Pemeriksaan hari ini
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-hp-text leading-tight">
            <span className="text-hp-primary">{summary.attentionCount} barang</span> perlu
            perhatian hari ini
          </h2>
          <p className="text-sm text-hp-text-secondary mt-2 leading-relaxed">
            Pemeriksaan singkat sekarang membantu menyelamatkan stok, menekan sisa pangan, dan menjaga keuntungan usaha.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link
              href="/inventaris"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-hp-primary hover:bg-hp-primary-hover text-white text-sm font-extrabold shadow-sm transition-colors"
            >
              Periksa barang
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/diskon"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-hp-surface/90 border border-hp-safe-border text-hp-primary text-sm font-extrabold hover:bg-white transition-colors"
            >
              Lihat saran diskon
            </Link>
          </div>
        </div>

        {/* Ilustrasi flat kantong belanja di kanan bawah */}
        <GroceryBagIllustration className="hidden sm:block absolute right-4 bottom-0 w-44 md:w-52 h-auto pointer-events-none" />
      </section>

      {/* Ringkasan Dampak & Runtun Hari Tanpa Sisa */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-hp-primary">
              Dampakmu
            </p>
            <h3 className="text-xl sm:text-2xl font-extrabold text-hp-text leading-tight">
              Penghematan kecil jadi berarti
            </h3>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-hp-critical-bg border border-hp-critical-border/70 text-hp-critical text-xs font-extrabold">
            <Flame className="w-4 h-4" strokeWidth={2.4} />
            <span>{summary.streakDays} hari tanpa sisa</span>
          </div>
        </div>

        {/* Grid 2+1 pada mobile (sesuai mockup), 3 kolom pada desktop */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5">
          <div className="rounded-card bg-hp-surface border border-hp-border shadow-card p-4">
            <div className="w-10 h-10 rounded-xl bg-hp-safe-bg text-hp-safe flex items-center justify-center mb-3">
              <Leaf className="w-5 h-5" />
            </div>
            <p className="text-xs font-bold text-hp-text-muted">Makanan diselamatkan</p>
            <p className="text-2xl sm:text-3xl font-extrabold text-hp-text mt-1">
              {formatKg(summary.savedKg)}{' '}
              <span className="text-base font-bold text-hp-text-muted">kg</span>
            </p>
            <p className="text-[11px] font-bold text-hp-primary mt-1">
              Dari tindakan yang dikonfirmasi
            </p>
          </div>

          <div className="rounded-card bg-hp-surface border border-hp-border shadow-card p-4">
            <div className="w-10 h-10 rounded-xl bg-hp-warning-bg text-hp-warning-text flex items-center justify-center mb-3">
              <Wallet className="w-5 h-5" />
            </div>
            <p className="text-xs font-bold text-hp-text-muted">Uang dihemat</p>
            <p className="text-2xl sm:text-3xl font-extrabold text-hp-text mt-1 break-words">
              {formatRupiah(summary.savedRp)}
            </p>
            <p className="text-[11px] font-bold text-hp-primary mt-1">
              Termasuk penjualan diskon
            </p>
          </div>

          <div className="col-span-2 md:col-span-1 rounded-card bg-hp-surface border border-hp-border shadow-card p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-hp-reuse-soft text-hp-reuse flex items-center justify-center">
                <Cloud className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-hp-surface-muted text-hp-text-muted">
                estimasi
              </span>
            </div>
            <p className="text-xs font-bold text-hp-text-muted">CO₂ dikurangi</p>
            <p className="text-2xl sm:text-3xl font-extrabold text-hp-text mt-1">
              {formatKg(summary.co2Kg)}{' '}
              <span className="text-base font-bold text-hp-text-muted">kg</span>
            </p>
            <p className="text-[11px] font-semibold text-hp-text-muted mt-1">
              Estimasi faktor emisi (perlu disitasi)
            </p>
          </div>
        </div>

        {/* Kartu Lencana Penyelamat Pangan */}
        <div className="rounded-card bg-hp-surface border border-hp-border shadow-card p-4 flex flex-col sm:flex-row sm:items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-hp-warning-bg border border-hp-warning-border text-hp-warning-text flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" strokeWidth={2.2} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-extrabold text-hp-text">
                Lencana: {summary.currentBadge?.label ?? 'Belum ada lencana'}
              </p>
              <span className="text-xs font-bold text-hp-text-muted">
                {summary.nextBadge
                  ? `${formatKg(summary.savedKg)} / ${summary.nextBadge.minKg} kg menuju ${summary.nextBadge.label}`
                  : 'Semua tingkat lencana tercapai!'}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-hp-surface-muted overflow-hidden mt-2">
              <div
                className="h-full rounded-full bg-hp-warning transition-all"
                style={{ width: `${badgeProgress}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Daftar barang diurutkan dari terbaru ke terlama */}
      <section>
        <div className="flex items-end justify-between gap-2 mb-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-hp-warning-text">
              Berikutnya
            </p>
            <h3 className="text-xl font-extrabold text-hp-text">Gunakan ini lebih dulu</h3>
          </div>
          <Link
            href="/inventaris"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-extrabold text-hp-primary hover:underline shrink-0"
          >
            Lihat inventaris
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {topItems.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      </section>

      {/* Kartu Hemat Cerdas (hanya barang aman & belum lewat tanggal!) */}
      {summary.smartTip && (
        <section className="rounded-card-lg bg-hp-reuse-soft border border-hp-reuse-border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-hp-reuse">
              <Sparkles className="w-3.5 h-3.5" />
              Hemat Cerdas
            </div>
            <h3 className="text-lg font-extrabold text-hp-text">
              {summary.smartTip.message}
            </h3>
            <p className="text-sm text-hp-text-secondary">{summary.smartTip.subtitle}</p>
          </div>
          <Link
            href={`/inventaris/${summary.smartTip.item.id}`}
            className="inline-flex items-center justify-center gap-1 px-4 py-2.5 rounded-xl bg-hp-surface border border-hp-reuse-border text-hp-reuse text-sm font-extrabold hover:bg-hp-reuse hover:text-white transition-colors shrink-0"
          >
            Tunjukkan caranya
            <ChevronRight className="w-4 h-4" />
          </Link>
        </section>
      )}

      {/* Tombol Reset Data Demo di mobile */}
      <div className="lg:hidden flex justify-center pt-2">
        <ResetDemoButton />
      </div>
    </div>
  );
}
