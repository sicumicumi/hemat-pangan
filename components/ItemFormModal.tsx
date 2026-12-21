'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
  CONTAMINATION_LABELS,
  FOOD_TYPE_OPTIONS,
  STORAGE_LABELS,
} from '@/lib/constants';
import { getTodayIso } from '@/lib/format';
import type { EnrichedItem } from '@/lib/data';

export function ItemFormModal({
  open,
  onClose,
  initialItem,
}: {
  open: boolean;
  onClose: () => void;
  initialItem?: EnrichedItem;
}) {
  const router = useRouter();
  const isEdit = Boolean(initialItem);

  const [name, setName] = useState(initialItem?.name ?? '');
  const [category, setCategory] = useState(initialItem?.category ?? 'sayur_buah');
  const [foodType, setFoodType] = useState(initialItem?.food_type ?? '');
  const [unitPrice, setUnitPrice] = useState(String(initialItem?.unit_price ?? 15000));
  const [stock, setStock] = useState(String(initialItem?.stock ?? 10));
  const [unit, setUnit] = useState(initialItem?.unit ?? 'pcs');
  const [unitWeightKg, setUnitWeightKg] = useState(String(initialItem?.unit_weight_kg ?? 0.25));
  const [storageType, setStorageType] = useState(initialItem?.storage_type ?? 'kulkas');
  const [purchasedAt, setPurchasedAt] = useState(initialItem?.purchased_at ?? getTodayIso());
  const [expiresAt, setExpiresAt] = useState(initialItem?.expires_at ?? '');
  const [physicalCondition, setPhysicalCondition] = useState(
    initialItem?.physical_condition ?? 'baik'
  );
  const [contamination, setContamination] = useState(initialItem?.contamination ?? 'tidak');
  const [estDailySales, setEstDailySales] = useState(
    initialItem?.est_daily_sales !== null && initialItem?.est_daily_sales !== undefined
      ? String(initialItem.est_daily_sales)
      : ''
  );
  const [manualTempC, setManualTempC] = useState(
    initialItem?.manual_temp_c !== null && initialItem?.manual_temp_c !== undefined
      ? String(initialItem.manual_temp_c)
      : ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function resetForm() {
    setName(initialItem?.name ?? '');
    setCategory(initialItem?.category ?? 'sayur_buah');
    setFoodType(initialItem?.food_type ?? '');
    setUnitPrice(String(initialItem?.unit_price ?? 15000));
    setStock(String(initialItem?.stock ?? 10));
    setUnit(initialItem?.unit ?? 'pcs');
    setUnitWeightKg(String(initialItem?.unit_weight_kg ?? 0.25));
    setStorageType(initialItem?.storage_type ?? 'kulkas');
    setPurchasedAt(initialItem?.purchased_at ?? getTodayIso());
    setExpiresAt(initialItem?.expires_at ?? '');
    setPhysicalCondition(initialItem?.physical_condition ?? 'baik');
    setContamination(initialItem?.contamination ?? 'tidak');
    setEstDailySales(
      initialItem?.est_daily_sales !== null && initialItem?.est_daily_sales !== undefined
        ? String(initialItem.est_daily_sales)
        : ''
    );
    setManualTempC(
      initialItem?.manual_temp_c !== null && initialItem?.manual_temp_c !== undefined
        ? String(initialItem.manual_temp_c)
        : ''
    );
    setSubmitting(false);
    setError(null);
  }

  function closeForm() {
    resetForm();
    onClose();
  }

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Nama barang wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        category,
        food_type: foodType || null,
        unit_price: Number(unitPrice) || 0,
        stock: Math.max(0, Math.round(Number(stock) || 0)),
        unit: unit.trim() || 'pcs',
        unit_weight_kg: Math.max(0.01, Number(unitWeightKg) || 0.25),
        storage_type: storageType,
        purchased_at: purchasedAt,
        expires_at: expiresAt.trim() ? expiresAt.trim() : null,
        physical_condition: physicalCondition,
        contamination,
        est_daily_sales: estDailySales.trim() !== '' ? Number(estDailySales) : null,
        manual_temp_c: manualTempC.trim() !== '' ? Number(manualTempC) : null,
      };

      const res = await fetch(
        isEdit ? `/api/items/${initialItem!.id}` : '/api/items',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Gagal menyimpan barang.');
        return;
      }

      router.refresh();
      resetForm();
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? 'Ubah barang' : 'Tambah barang baru'}
    >
      <div className="w-full sm:max-w-lg bg-hp-surface rounded-t-2xl sm:rounded-card-lg border border-hp-border shadow-card-hover max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-hp-border">
          <div>
            <h2 className="text-lg font-extrabold text-hp-text">
              {isEdit ? 'Edit barang' : 'Tambah barang manual'}
            </h2>
            <p className="text-xs text-hp-text-muted">
              Kosongkan tanggal kedaluwarsa agar dihitung otomatis dari panduan umur simpan.
            </p>
          </div>
          <button
            type="button"
            onClick={closeForm}
            className="p-2 rounded-xl hover:bg-hp-surface-muted text-hp-text-muted"
            aria-label="Tutup formulir"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-hp-expired-bg border border-hp-expired-border text-xs font-bold text-hp-expired">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-hp-text-secondary mb-1">
              Nama barang *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Susu segar pasteurisasi"
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-hp-bg border border-hp-border text-sm font-semibold text-hp-text focus:outline-none focus:ring-2 focus:ring-hp-primary/40"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-hp-text-secondary mb-1">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as never)}
                className="w-full px-3 py-2.5 rounded-xl bg-hp-bg border border-hp-border text-sm font-semibold text-hp-text"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-hp-text-secondary mb-1">
                Jenis panduan umur simpan
              </label>
              <select
                value={foodType}
                onChange={(e) => setFoodType(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-hp-bg border border-hp-border text-sm font-semibold text-hp-text"
              >
                <option value="">Otomatis dari kategori</option>
                {FOOD_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-hp-text-secondary mb-1">
                Stok
              </label>
              <input
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-hp-bg border border-hp-border text-sm font-semibold text-hp-text"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-hp-text-secondary mb-1">
                Satuan
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="pcs / botol"
                className="w-full px-3 py-2.5 rounded-xl bg-hp-bg border border-hp-border text-sm font-semibold text-hp-text"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-hp-text-secondary mb-1">
                Berat/satuan (kg)
              </label>
              <input
                type="number"
                value={unitWeightKg}
                onChange={(e) => setUnitWeightKg(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-hp-bg border border-hp-border text-sm font-semibold text-hp-text"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-hp-text-secondary mb-1">
                Harga per satuan (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-hp-bg border border-hp-border text-sm font-semibold text-hp-text"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-hp-text-secondary mb-1">
                Tempat simpan
              </label>
              <select
                value={storageType}
                onChange={(e) => setStorageType(e.target.value as never)}
                className="w-full px-3 py-2.5 rounded-xl bg-hp-bg border border-hp-border text-sm font-semibold text-hp-text"
              >
                {Object.entries(STORAGE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-hp-text-secondary mb-1">
                Tanggal beli
              </label>
              <input
                type="date"
                value={purchasedAt}
                onChange={(e) => setPurchasedAt(e.target.value)}
                required
                className="w-full px-3 py-2.5 rounded-xl bg-hp-bg border border-hp-border text-sm font-semibold text-hp-text"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-hp-text-secondary mb-1">
                Tanggal kedaluwarsa (opsional)
              </label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-hp-bg border border-hp-border text-sm font-semibold text-hp-text"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-hp-text-secondary mb-1">
                Kondisi fisik
              </label>
              <select
                value={physicalCondition}
                onChange={(e) => setPhysicalCondition(e.target.value as never)}
                className="w-full px-3 py-2.5 rounded-xl bg-hp-bg border border-hp-border text-sm font-semibold text-hp-text"
              >
                {Object.entries(CONDITION_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-hp-text-secondary mb-1">
                Indikasi kontaminasi
              </label>
              <select
                value={contamination}
                onChange={(e) => setContamination(e.target.value as never)}
                className="w-full px-3 py-2.5 rounded-xl bg-hp-bg border border-hp-border text-sm font-semibold text-hp-text"
              >
                {Object.entries(CONTAMINATION_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-hp-text-secondary mb-1">
                Estimasi terjual/hari (cadangan)
              </label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={estDailySales}
                onChange={(e) => setEstDailySales(e.target.value)}
                placeholder="Kosongkan jika belum tahu"
                className="w-full px-3 py-2.5 rounded-xl bg-hp-bg border border-hp-border text-sm font-semibold text-hp-text"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-hp-text-secondary mb-1">
                Suhu manual (°C, opsional)
              </label>
              <input
                type="number"
                step={0.5}
                value={manualTempC}
                onChange={(e) => setManualTempC(e.target.value)}
                placeholder="Default dari tempat simpan"
                className="w-full px-3 py-2.5 rounded-xl bg-hp-bg border border-hp-border text-sm font-semibold text-hp-text"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-hp-border">
            <button
              type="button"
              onClick={closeForm}
              className="px-4 py-2.5 rounded-xl border border-hp-border text-sm font-bold text-hp-text-secondary hover:bg-hp-surface-muted"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-hp-primary text-white text-sm font-extrabold hover:bg-hp-primary-hover disabled:opacity-60"
            >
              {submitting ? 'Menyimpan...' : isEdit ? 'Simpan perubahan' : 'Tambahkan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
