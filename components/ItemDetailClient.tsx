'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Pencil,
  Trash2,
  Thermometer,
  Tag,
  Recycle,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import type { EnrichedItem } from '@/lib/data';
import {
  ACTION_LABELS,
  CATEGORY_LABELS,
  CONDITION_LABELS,
  CONTAMINATION_LABELS,
  STORAGE_LABELS,
} from '@/lib/constants';
import { cn, formatRupiah, formatShortDate } from '@/lib/format';
import { FoodIcon } from './FoodIcon';
import { SafetyBadge, UrgencyBadge } from './StatusBadge';
import { FuzzyTracePanel } from './FuzzyTracePanel';
import { ItemFormModal } from './ItemFormModal';

export function ItemDetailClient({ item }: { item: EnrichedItem }) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [qty, setQty] = useState(Math.min(1, Math.max(1, item.stock)));
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  async function recordAction(
    type: 'dipakai' | 'diskon_diterapkan' | 'diolah' | 'dikomposkan' | 'dibuang',
    discountPercent?: number
  ) {
    setBusy(true);
    try {
      const res = await fetch('/api/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_id: item.id,
          type,
          quantity: Math.max(1, Math.min(qty, Math.max(1, item.stock))),
          discount_percent: discountPercent ?? null,
          reduce_stock: type !== 'diskon_diterapkan',
        }),
      });
      if (res.ok) {
        setToast(`Tindakan "${ACTION_LABELS[type]}" dicatat.`);
        router.refresh();
        setTimeout(() => setToast(null), 3000);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Hapus "${item.name}" beserta riwayat penjualan & tindakannya?`)) {
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/items/${item.id}`, { method: 'DELETE' });
      if (res.ok) {
        router.push('/inventaris');
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  const storageTone =
    item.storageInfo.decision === 'sesuai_panduan'
      ? 'bg-hp-safe-bg border-hp-safe-border text-hp-safe'
      : item.storageInfo.decision === 'segera_konsumsi'
        ? 'bg-hp-warning-bg border-hp-warning-border text-hp-warning-text'
        : 'bg-hp-critical-bg border-hp-critical-border text-hp-critical';

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/inventaris"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-hp-text-secondary hover:text-hp-primary"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Inventaris
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-hp-surface border border-hp-border text-xs font-bold text-hp-text hover:bg-hp-surface-muted"
          >
            <Pencil className="w-3.5 h-3.5" />
            Edit
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-hp-expired-bg border border-hp-expired-border text-xs font-bold text-hp-expired hover:opacity-90"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Hapus
          </button>
        </div>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-hp-primary-light border border-hp-safe-border text-sm font-bold text-hp-primary">
          {toast}
        </div>
      )}

      {/* Ringkasan utama */}
      <div className="rounded-card-lg bg-hp-surface border border-hp-border shadow-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <FoodIcon name={item.name} category={item.category as never} size="lg" />
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <UrgencyBadge status={item.urgency.status} />
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-hp-surface-muted text-hp-text-secondary">
                {CATEGORY_LABELS[item.category as keyof typeof CATEGORY_LABELS]}
              </span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-hp-surface-muted text-hp-text-secondary">
                {STORAGE_LABELS[item.storage_type]}
              </span>
            </div>
            <h2 className="text-2xl font-extrabold text-hp-text">{item.name}</h2>
            <p className="text-sm text-hp-text-secondary mt-1">
              Dibeli {formatShortDate(item.purchased_at)}
              {item.effectiveExpiresAt && ` · Batas simpan ${formatShortDate(item.effectiveExpiresAt)}`}
              {!item.expires_at && ' (estimasi dari panduan umur simpan)'}
            </p>
          </div>

          <div className="sm:text-right bg-hp-bg sm:bg-transparent rounded-xl p-3 sm:p-0">
            <p
              className={cn(
                'text-2xl font-extrabold',
                item.remainingDays < 0 ? 'text-hp-expired' : 'text-hp-text'
              )}
            >
              {item.remainingDays < 0
                ? `Lewat ${Math.abs(item.remainingDays)} hari`
                : `${item.remainingDays} hari lagi`}
            </p>
            <p className="text-xs font-bold text-hp-text-muted mt-0.5">
              Stok {item.stock} {item.unit} · {formatRupiah(item.unit_price)}/{item.unit}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-hp-border text-xs">
          <div>
            <p className="text-hp-text-muted font-bold">Kondisi fisik</p>
            <p className="font-extrabold text-hp-text mt-0.5">
              {CONDITION_LABELS[item.physical_condition]}
            </p>
          </div>
          <div>
            <p className="text-hp-text-muted font-bold">Kontaminasi</p>
            <p className="font-extrabold text-hp-text mt-0.5">
              {CONTAMINATION_LABELS[item.contamination]}
            </p>
          </div>
          <div>
            <p className="text-hp-text-muted font-bold">Rata-rata terjual</p>
            <p className="font-extrabold text-hp-text mt-0.5">
              {item.dailySales !== null ? `${item.dailySales}/hari` : 'Belum ada data'}
            </p>
          </div>
          <div>
            <p className="text-hp-text-muted font-bold">Berat per satuan</p>
            <p className="font-extrabold text-hp-text mt-0.5">{item.unit_weight_kg} kg</p>
          </div>
        </div>

        {/* Tombol cepat tindakan */}
        <div className="mt-5 pt-4 border-t border-hp-border flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 mr-1">
            <label htmlFor="act-qty" className="text-xs font-bold text-hp-text-secondary">
              Jumlah:
            </label>
            <input
              id="act-qty"
              type="number"
              min={1}
              max={Math.max(1, item.stock)}
              value={qty}
              onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
              className="w-16 px-2 py-1.5 rounded-xl bg-hp-bg border border-hp-border text-xs font-bold text-hp-text text-center"
            />
          </div>
          <button
            type="button"
            disabled={busy || item.stock <= 0}
            onClick={() => recordAction('dipakai')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-hp-primary text-white text-xs font-extrabold hover:bg-hp-primary-hover disabled:opacity-50"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Dipakai
          </button>
          <Link
            href="/diskon"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-hp-warning-bg border border-hp-warning-border text-hp-warning-text text-xs font-extrabold"
          >
            <Tag className="w-3.5 h-3.5" />
            Diskon
          </Link>
          <Link
            href="/guna-ulang"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-hp-reuse-bg border border-hp-reuse-border text-hp-reuse text-xs font-extrabold"
          >
            <Recycle className="w-3.5 h-3.5" />
            Guna Ulang
          </Link>
          <button
            type="button"
            disabled={busy || item.stock <= 0}
            onClick={() => recordAction('dibuang')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-hp-expired-bg border border-hp-expired-border text-hp-expired text-xs font-extrabold hover:opacity-90 disabled:opacity-50"
          >
            <XCircle className="w-3.5 h-3.5" />
            Buang
          </button>
        </div>
      </div>

      {/* Perbandingan umur simpan & Info Penyimpanan (Fungsi 3) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-card bg-hp-surface border border-hp-border shadow-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Thermometer className="w-5 h-5 text-hp-primary" />
            <h3 className="text-base font-extrabold text-hp-text">
              Info penyimpanan (Fungsi 3)
            </h3>
          </div>

          <div className={cn('rounded-xl border px-3.5 py-2.5 flex items-start gap-2.5', storageTone)}>
            {item.storageInfo.decision === 'sesuai_panduan' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : item.storageInfo.decision === 'segera_konsumsi' ? (
              <Clock className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <div className="text-xs">
              <p className="font-extrabold">{item.storageInfo.label}</p>
              <p className="mt-0.5 leading-relaxed opacity-90">{item.storageInfo.reason}</p>
            </div>
          </div>

          {item.shelfLifeComparison.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-bold text-hp-text-secondary mb-2">
                Perbandingan umur simpan ({item.foodTypeResolved.replace(/_/g, ' ')})
              </p>
              <div className="flex flex-wrap gap-2">
                {item.shelfLifeComparison.map((sl) => (
                  <div
                    key={sl.storage_type}
                    className={cn(
                      'px-3 py-2 rounded-xl border text-xs font-bold',
                      sl.storage_type === item.storage_type
                        ? 'bg-hp-primary-light border-hp-safe-border text-hp-primary'
                        : 'bg-hp-bg border-hp-border text-hp-text-secondary'
                    )}
                  >
                    {STORAGE_LABELS[sl.storage_type]}: {sl.shelf_days} hari
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-hp-text-muted mt-2">
                Nilai referensi bersifat estimasi awal (perlu diverifikasi) dan tidak pernah memperpanjang tanggal kedaluwarsa.
              </p>
            </div>
          )}

          <FuzzyTracePanel trace={item.storageInfo.trace} title="Lihat perhitungan fuzzy penyimpanan" />
        </section>

        {/* Saran Diskon (Fungsi 1) */}
        <section className="rounded-card bg-hp-surface border border-hp-border shadow-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Tag className="w-5 h-5 text-hp-warning-text" />
            <h3 className="text-base font-extrabold text-hp-text">
              Saran diskon (Fungsi 1)
            </h3>
          </div>

          <div className="rounded-xl bg-hp-bg border border-hp-border p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase text-hp-text-muted">Hari ini</p>
                <p className="text-xl font-extrabold text-hp-primary">
                  {item.discountToday.eligible && item.discountToday.recommendedPercent >= 5
                    ? `Diskon ${item.discountToday.recommendedPercent}%`
                    : item.discountToday.headline}
                </p>
              </div>
              <span className="text-hp-text-muted font-bold">→</span>
              <div className="text-right">
                <p className="text-[11px] font-bold uppercase text-hp-text-muted">Besok</p>
                <p className="text-xl font-extrabold text-hp-text">
                  {item.discountTomorrow.eligible && item.discountTomorrow.recommendedPercent >= 5
                    ? `Diskon ${item.discountTomorrow.recommendedPercent}%`
                    : item.discountTomorrow.headline}
                </p>
              </div>
            </div>
            <p className="text-xs text-hp-text-secondary mt-2">{item.discountToday.reason}</p>
          </div>

          {item.discountToday.eligible && item.discountToday.recommendedPercent >= 5 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => recordAction('diskon_diterapkan', item.discountToday.recommendedPercent)}
              className="mt-3 w-full py-2.5 rounded-xl bg-hp-primary text-white text-xs font-extrabold hover:bg-hp-primary-hover disabled:opacity-50"
            >
              Terapkan saran diskon {item.discountToday.recommendedPercent}%
            </button>
          )}

          <FuzzyTracePanel trace={item.discountToday.trace} title="Lihat perhitungan fuzzy diskon" />
        </section>
      </div>

      {/* Evaluasi Guna Ulang (Fungsi 2) */}
      <section className="rounded-card bg-hp-surface border border-hp-border shadow-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Recycle className="w-5 h-5 text-hp-reuse" />
            <h3 className="text-base font-extrabold text-hp-text">
              Evaluasi guna ulang (Fungsi 2)
            </h3>
          </div>
          <SafetyBadge level={item.reuse.safetyLevel} label={item.reuse.safetyLabel} />
        </div>
        <p className="text-sm font-bold text-hp-text">{item.reuse.headline}</p>
        <p className="text-xs text-hp-text-secondary mt-1">{item.reuse.reason}</p>
        <FuzzyTracePanel trace={item.reuse.trace} title="Lihat perhitungan fuzzy guna ulang" />
      </section>

      {/* Riwayat penjualan & tindakan */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-card bg-hp-surface border border-hp-border shadow-card p-5">
          <h3 className="text-base font-extrabold text-hp-text mb-3">Riwayat penjualan terbaru</h3>
          {item.recentSales.length === 0 ? (
            <p className="text-xs text-hp-text-muted">Belum ada riwayat penjualan tercatat.</p>
          ) : (
            <ul className="divide-y divide-hp-border/70">
              {item.recentSales.map((s) => (
                <li key={s.id} className="py-2 flex items-center justify-between text-xs">
                  <span className="text-hp-text-secondary font-semibold">
                    {formatShortDate(s.sold_at)}
                  </span>
                  <span className="font-extrabold text-hp-text">
                    {s.quantity} {item.unit}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-card bg-hp-surface border border-hp-border shadow-card p-5">
          <h3 className="text-base font-extrabold text-hp-text mb-3">Riwayat tindakan</h3>
          {item.recentActions.length === 0 ? (
            <p className="text-xs text-hp-text-muted">Belum ada tindakan dikonfirmasi untuk barang ini.</p>
          ) : (
            <ul className="divide-y divide-hp-border/70">
              {item.recentActions.map((a) => (
                <li key={a.id} className="py-2 flex items-center justify-between text-xs">
                  <span className="text-hp-text-secondary font-semibold">
                    {ACTION_LABELS[a.type]}
                    {a.discount_percent ? ` (${a.discount_percent}%)` : ''} · {formatShortDate(a.created_at)}
                  </span>
                  <span className="font-extrabold text-hp-text">
                    {a.quantity} {item.unit}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <ItemFormModal open={editOpen} onClose={() => setEditOpen(false)} initialItem={item} />
    </div>
  );
}
