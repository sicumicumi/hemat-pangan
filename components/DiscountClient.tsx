'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  BarChart2,
  Check,
  X,
  ArrowRight,
  Info,
  AlertCircle,
} from 'lucide-react';
import type { EnrichedItem } from '@/lib/data';
import { FUZZY_CONFIG } from '@/lib/fuzzy';
import { cn, formatRupiah } from '@/lib/format';
import { FoodIcon } from './FoodIcon';
import { UrgencyBadge } from './StatusBadge';
import { FuzzyTracePanel } from './FuzzyTracePanel';

export function DiscountClient({ items }: { items: EnrichedItem[] }) {
  const router = useRouter();
  const [ignoredIds, setIgnoredIds] = useState<number[]>([]);
  const [appliedToast, setAppliedToast] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const activeItems = items.filter((it) => it.status === 'aktif');
  const recommended = activeItems.filter(
    (it) =>
      it.discountToday.eligible &&
      it.discountToday.recommendedPercent >= FUZZY_CONFIG.minActionableDiscountPercent &&
      !ignoredIds.includes(it.id)
  );
  const needsDataItems = activeItems.filter((it) => it.discountToday.needsData);
  const noDiscountYet = activeItems.filter(
    (it) =>
      it.discountToday.eligible &&
      it.discountToday.recommendedPercent < FUZZY_CONFIG.minActionableDiscountPercent
  );

  async function applyDiscount(item: EnrichedItem) {
    const qty = Math.min(item.stock, Math.max(1, Math.round(item.dailySales ?? 1)));
    setBusyId(item.id);
    try {
      const res = await fetch('/api/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_id: item.id,
          type: 'diskon_diterapkan',
          quantity: qty,
          discount_percent: item.discountToday.recommendedPercent,
          reduce_stock: false,
        }),
      });
      if (res.ok) {
        setAppliedToast(
          `Saran diskon ${item.discountToday.recommendedPercent}% untuk ${item.name} dicatat (${qty} ${item.unit}).`
        );
        router.refresh();
        setTimeout(() => setAppliedToast(null), 3500);
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Hero Banner sesuai referensi warna amber lembut */}
      <section className="rounded-card-lg bg-hp-warning-bg border border-hp-warning-border p-5 sm:p-6">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-hp-warning-text mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          Asisten Harga (Fuzzy Mamdani)
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-hp-text leading-tight">
          Jual lebih banyak. Kurangi limbah.
        </h2>
        <p className="text-sm text-hp-text-secondary mt-1.5 max-w-2xl">
          Saran dihitung otomatis dari sisa umur simpan, jumlah stok, dan riwayat penjualan 7 hari terakhir.
          Ini hanya saran untuk pemilik usaha — tidak ada publikasi ke pembeli atau marketplace.
        </p>
        <p className="text-[11px] font-bold text-hp-warning-text mt-2">
          Mode variabel stok aktif: <code className="px-1.5 py-0.5 rounded bg-white/70">{FUZZY_CONFIG.stockMode}</code> (dapat diubah di lib/fuzzy/config.ts)
        </p>
      </section>

      {appliedToast && (
        <div className="p-3.5 rounded-xl bg-hp-primary-light border border-hp-safe-border text-sm font-bold text-hp-primary flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          {appliedToast}
        </div>
      )}

      {/* Rekomendasi aktif hari ini */}
      <section>
        <div className="flex items-end justify-between gap-2 mb-3">
          <div>
            <h3 className="text-xl font-extrabold text-hp-text">Rekomendasi hari ini</h3>
            <p className="text-xs text-hp-text-muted">
              Nilai “Besok” dihitung ulang dengan fuzzy pada sisa waktu dikurangi 1 hari.
            </p>
          </div>
          {ignoredIds.length > 0 && (
            <button
              type="button"
              onClick={() => setIgnoredIds([])}
              className="text-xs font-bold text-hp-primary hover:underline shrink-0"
            >
              Tampilkan lagi ({ignoredIds.length})
            </button>
          )}
        </div>

        {recommended.length === 0 ? (
          <div className="rounded-card bg-hp-surface border border-hp-border p-8 text-center">
            <p className="font-extrabold text-hp-text">Belum ada saran diskon aktif</p>
            <p className="text-xs text-hp-text-muted mt-1">
              Semua barang aman atau saran telah diabaikan pada sesi ini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {recommended.map((item) => {
              const todayPct = item.discountToday.recommendedPercent;
              const tomorrowEligible = item.discountTomorrow.eligible;
              const tomorrowPct = item.discountTomorrow.recommendedPercent;
              const estPrice = item.unit_price * (1 - todayPct / 100);

              return (
                <article
                  key={item.id}
                  className="rounded-card bg-hp-surface border border-hp-border shadow-card p-5 flex flex-col"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <FoodIcon name={item.name} category={item.category as never} />
                      <div className="min-w-0">
                        <Link
                          href={`/inventaris/${item.id}`}
                          className="font-extrabold text-base text-hp-text hover:text-hp-primary truncate block"
                        >
                          {item.name}
                        </Link>
                        <p className="text-xs font-semibold text-hp-text-muted">
                          Stok {item.stock} {item.unit} · Harga normal {formatRupiah(item.unit_price)}
                        </p>
                      </div>
                    </div>
                    <UrgencyBadge status={item.urgency.status} />
                  </div>

                  {/* Perbandingan HARI INI vs BESOK */}
                  <div className="mt-4 rounded-xl bg-hp-bg border border-hp-border p-3.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-hp-text-muted">
                        Hari ini
                      </p>
                      <p className="text-xl font-extrabold text-hp-primary mt-0.5">
                        Diskon {todayPct}%
                      </p>
                      <p className="text-[11px] font-semibold text-hp-text-secondary">
                        ≈ {formatRupiah(estPrice)}
                      </p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-hp-text-muted" />
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-hp-text-muted">
                        Besok
                      </p>
                      {tomorrowEligible ? (
                        <>
                          <p
                            className={cn(
                              'text-xl font-extrabold mt-0.5',
                              tomorrowPct > todayPct ? 'text-hp-critical' : 'text-hp-text'
                            )}
                          >
                            Diskon {tomorrowPct}%
                          </p>
                          <p className="text-[11px] font-semibold text-hp-text-secondary">
                            (sisa {item.remainingDays - 1} hari)
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="text-sm font-extrabold text-hp-expired mt-1">
                            Lewat tanggal
                          </p>
                          <p className="text-[11px] font-semibold text-hp-text-muted">
                            Tidak dijual
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Alasan fuzzy */}
                  <div className="mt-3 flex items-start gap-2 text-xs text-hp-text-secondary">
                    <BarChart2 className="w-4 h-4 text-hp-primary shrink-0 mt-0.5" />
                    <p className="font-semibold">
                      {item.discountToday.reason}
                      {item.salesSource === 'est_daily_sales' && ' (memakai estimasi awal)'}
                    </p>
                  </div>

                  {/* Tombol Terapkan / Abaikan (BUKAN Publish!) */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => applyDiscount(item)}
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-hp-primary text-white text-xs sm:text-sm font-extrabold hover:bg-hp-primary-hover transition-colors disabled:opacity-50"
                    >
                      <Check className="w-4 h-4" />
                      {item.hasRecentDiscountApplied ? 'Terapkan lagi' : 'Terapkan'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIgnoredIds((prev) => [...prev, item.id])}
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-hp-surface border border-hp-border text-hp-text-secondary text-xs sm:text-sm font-bold hover:bg-hp-surface-muted transition-colors"
                    >
                      <X className="w-4 h-4" />
                      Abaikan
                    </button>
                  </div>

                  <FuzzyTracePanel trace={item.discountToday.trace} />
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Barang dengan data penjualan belum lengkap */}
      {needsDataItems.length > 0 && (
        <section className="rounded-card bg-hp-surface border border-hp-border p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle className="w-4 h-4 text-hp-warning-text" />
            <h3 className="text-sm font-extrabold text-hp-text">
              Perlu dilengkapi data penjualan ({needsDataItems.length})
            </h3>
          </div>
          <p className="text-xs text-hp-text-muted mb-3">
            Sistem tidak menebak saran diskon jika riwayat penjualan 7 hari & estimasi harian kosong.
          </p>
          <div className="flex flex-wrap gap-2">
            {needsDataItems.map((it) => (
              <Link
                key={it.id}
                href={`/inventaris/${it.id}`}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-hp-bg border border-hp-border text-xs font-bold text-hp-text hover:border-hp-primary"
              >
                <span>{it.name}</span>
                <span className="text-hp-primary">Lengkapi →</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Barang yang belum perlu diskon (< 5%) */}
      {noDiscountYet.length > 0 && (
        <section className="rounded-card bg-hp-surface border border-hp-border p-4">
          <div className="flex items-center gap-2 mb-2">
            <Info className="w-4 h-4 text-hp-safe" />
            <h3 className="text-sm font-extrabold text-hp-text">
              Belum perlu diskon ({noDiscountYet.length})
            </h3>
          </div>
          <ul className="divide-y divide-hp-border/70">
            {noDiscountYet.map((it) => (
              <li key={it.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                <Link href={`/inventaris/${it.id}`} className="font-bold text-hp-text hover:text-hp-primary">
                  {it.name}
                </Link>
                <span className="text-hp-text-muted font-semibold">
                  Skor fuzzy {it.discountToday.rawPercent}% · {it.discountToday.reason}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
