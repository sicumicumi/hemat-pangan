'use client';

import { useMemo, useState } from 'react';
import {
  Camera,
  Plus,
  ScanLine,
  Snowflake,
  Refrigerator,
  Sun,
  Archive,
  Search,
} from 'lucide-react';
import type { EnrichedItem } from '@/lib/data';
import { CATEGORY_LABELS, STORAGE_LABELS } from '@/lib/constants';
import { cn } from '@/lib/format';
import { ItemCard } from './ItemCard';
import { ItemFormModal } from './ItemFormModal';

const STORAGE_CHIPS = [
  { id: 'semua', label: 'Semua', Icon: null },
  { id: 'kulkas', label: STORAGE_LABELS.kulkas, Icon: Refrigerator },
  { id: 'freezer', label: STORAGE_LABELS.freezer, Icon: Snowflake },
  { id: 'suhu_ruang', label: STORAGE_LABELS.suhu_ruang, Icon: Sun },
  { id: 'rak_kering', label: STORAGE_LABELS.rak_kering, Icon: Archive },
] as const;

export function InventoryClient({ items }: { items: EnrichedItem[] }) {
  const [storageFilter, setStorageFilter] = useState<string>('semua');
  const [statusFilter, setStatusFilter] = useState<string>('semua');
  const [categoryFilter, setCategoryFilter] = useState<string>('semua');
  const [query, setQuery] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  const filtered = useMemo(() => {
    return items.filter((it) => {
      if (storageFilter !== 'semua' && it.storage_type !== storageFilter) return false;
      if (statusFilter !== 'semua' && it.urgency.status !== statusFilter) return false;
      if (categoryFilter !== 'semua' && it.category !== categoryFilter) return false;
      if (query.trim() && !it.name.toLowerCase().includes(query.trim().toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [items, storageFilter, statusFilter, categoryFilter, query]);

  return (
    <div className="space-y-6">
      {/* Header teks sesuai referensi */}
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-hp-primary mb-1">
          Selalu siap
        </p>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-hp-text leading-tight">
          Apa yang ada di dapurmu?
        </h2>
        <p className="text-sm text-hp-text-secondary mt-1">
          Diurutkan dari yang terbaru ke terlama berdasarkan tanggal pembelian.
        </p>
      </div>

      {/* Filter tempat simpan (horizontal chips) */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {STORAGE_CHIPS.map(({ id, label, Icon }) => {
          const active = storageFilter === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setStorageFilter(id)}
              className={cn(
                'inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap border transition-colors shrink-0',
                active
                  ? 'bg-hp-primary text-white border-hp-primary'
                  : 'bg-hp-surface text-hp-text-secondary border-hp-border hover:bg-hp-surface-muted'
              )}
            >
              {Icon && <Icon className="w-3.5 h-3.5" />}
              {label}
            </button>
          );
        })}
      </div>

      {/* Filter tambahan: pencarian, status, dan kategori */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-hp-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama barang..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-hp-surface border border-hp-border text-sm font-semibold text-hp-text focus:outline-none focus:ring-2 focus:ring-hp-primary/30"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter status"
          className="px-3 py-2 rounded-xl bg-hp-surface border border-hp-border text-sm font-semibold text-hp-text"
        >
          <option value="semua">Semua status</option>
          <option value="kedaluwarsa">Kedaluwarsa</option>
          <option value="kritis">Kritis</option>
          <option value="segera">Segera</option>
          <option value="aman">Aman</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter kategori"
          className="px-3 py-2 rounded-xl bg-hp-surface border border-hp-border text-sm font-semibold text-hp-text"
        >
          <option value="semua">Semua kategori</option>
          {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>

      {/* Kartu aksi tambah barang (mengikuti referensi mockup) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <button
          type="button"
          disabled
          className="flex items-center justify-between gap-3 p-4 rounded-card border-2 border-dashed border-hp-border bg-hp-surface/60 text-left opacity-70 cursor-not-allowed"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-hp-surface-muted flex items-center justify-center text-hp-text-muted">
              <ScanLine className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-hp-text">Pindai barcode</p>
              <p className="text-xs text-hp-text-muted">Tidak aktif di prototipe</p>
            </div>
          </div>
          <span className="text-[10px] font-extrabold uppercase px-2 py-1 rounded-full bg-hp-surface-muted text-hp-text-muted shrink-0">
            Segera hadir
          </span>
        </button>

        <button
          type="button"
          disabled
          className="flex items-center justify-between gap-3 p-4 rounded-card border-2 border-dashed border-hp-border bg-hp-surface/60 text-left opacity-70 cursor-not-allowed"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-hp-surface-muted flex items-center justify-center text-hp-text-muted">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-hp-text">Foto struk</p>
              <p className="text-xs text-hp-text-muted">Tidak aktif di prototipe</p>
            </div>
          </div>
          <span className="text-[10px] font-extrabold uppercase px-2 py-1 rounded-full bg-hp-surface-muted text-hp-text-muted shrink-0">
            Segera hadir
          </span>
        </button>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="flex items-center justify-between gap-3 p-4 rounded-card border-2 border-dashed border-hp-primary/50 bg-hp-primary-light/60 hover:bg-hp-primary-light transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-hp-primary text-white flex items-center justify-center">
              <Plus className="w-5 h-5" strokeWidth={2.5} />
            </div>
            <div>
              <p className="text-sm font-extrabold text-hp-text">Tambah manual</p>
              <p className="text-xs text-hp-text-secondary">Masukkan detail stok baru</p>
            </div>
          </div>
        </button>
      </div>

      {/* Daftar barang */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-extrabold text-hp-text">Semua barang</h3>
          <span className="text-xs font-bold text-hp-text-muted">
            {filtered.length} barang
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-card bg-hp-surface border border-hp-border p-10 text-center">
            <p className="font-extrabold text-hp-text">Tidak ada barang yang cocok</p>
            <p className="text-sm text-hp-text-muted mt-1">
              Ubah filter atau tambahkan barang baru secara manual.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filtered.map((item) => (
              <ItemCard key={item.id} item={item} showQuickSale />
            ))}
          </div>
        )}
      </section>

      <ItemFormModal open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  );
}
