'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Check } from 'lucide-react';
import type { EnrichedItem } from '@/lib/data';
import { CATEGORY_LABELS, STORAGE_LABELS } from '@/lib/constants';
import { cn, formatShortDate } from '@/lib/format';
import { FoodIcon } from './FoodIcon';
import { UrgencyBadge } from './StatusBadge';

export function ItemCard({
  item,
  showQuickSale = false,
}: {
  item: EnrichedItem;
  showQuickSale?: boolean;
}) {
  const router = useRouter();
  const [saleQty, setSaleQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  const barColor =
    item.urgency.status === 'kedaluwarsa'
      ? 'bg-hp-expired'
      : item.urgency.status === 'kritis'
        ? 'bg-hp-critical'
        : item.urgency.status === 'segera'
          ? 'bg-hp-warning'
          : 'bg-hp-safe';

  const daysDisplay =
    item.remainingDays < 0
      ? { top: 'Lewat', bottom: `${Math.abs(item.remainingDays)} hari` }
      : item.remainingDays === 0
        ? { top: 'Hari ini', bottom: 'batas akhir' }
        : { top: String(item.remainingDays), bottom: 'hari lagi' };

  async function recordSale(qty: number) {
    if (qty <= 0 || item.stock <= 0) return;
    setBusy(true);
    try {
      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item_id: item.id, quantity: qty }),
      });
      if (res.ok) {
        setSavedFlash(true);
        router.refresh();
        setTimeout(() => setSavedFlash(false), 1800);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-card bg-hp-surface border border-hp-border/80 shadow-card hover:shadow-card-hover transition-shadow p-4">
      <Link href={`/inventaris/${item.id}`} className="block group">
        <div className="flex items-start gap-3">
          <FoodIcon name={item.name} category={item.category as never} />

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-extrabold text-[15px] text-hp-text group-hover:text-hp-primary transition-colors truncate">
                  {item.name}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <UrgencyBadge status={item.urgency.status} />
                  {item.contamination !== 'tidak' && (
                    <span className="text-[11px] font-bold text-hp-expired bg-hp-expired-bg border border-hp-expired-border px-2 py-0.5 rounded-full">
                      Kontaminasi: {item.contamination}
                    </span>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0">
                <p
                  className={cn(
                    'text-lg font-extrabold leading-none',
                    item.urgency.status === 'kedaluwarsa'
                      ? 'text-hp-expired'
                      : 'text-hp-text'
                  )}
                >
                  {daysDisplay.top}
                </p>
                <p className="text-[11px] font-semibold text-hp-text-muted mt-0.5">
                  {daysDisplay.bottom}
                </p>
              </div>
            </div>

            <p className="text-xs font-semibold text-hp-text-muted mt-1.5 truncate">
              Dibeli {formatShortDate(item.purchased_at)} · {CATEGORY_LABELS[item.category as keyof typeof CATEGORY_LABELS]} · {STORAGE_LABELS[item.storage_type]} · Stok {item.stock} {item.unit}
            </p>
          </div>
        </div>

        {/* Bar sisa umur */}
        <div className="mt-3.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-hp-text-muted mb-1">
            <span>
              {item.remainingDays < 0
                ? `Terlambat ${Math.abs(item.remainingDays)} hari`
                : `Hari ke-${item.storageDays} dari ${item.totalShelfDays}`}
            </span>
            <span>{item.remainingDays < 0 ? '100% lewat' : `${item.usedShelfPercent}% terpakai`}</span>
          </div>
          <div className="w-full h-2 rounded-full bg-hp-surface-muted overflow-hidden">
            <div
              className={cn('h-full rounded-full transition-all', barColor)}
              style={{ width: `${item.remainingDays < 0 ? 100 : Math.max(6, item.usedShelfPercent)}%` }}
            />
          </div>
        </div>
      </Link>

      {/* Kontrol cepat penjualan untuk tab Inventaris */}
      {showQuickSale && item.stock > 0 && (
        <div className="mt-3 pt-3 border-t border-hp-border/70 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-hp-text-secondary">
            Catat penjualan cepat:
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => recordSale(1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-hp-primary-light text-hp-primary hover:bg-hp-primary hover:text-white text-xs font-extrabold transition-colors disabled:opacity-50"
            >
              {savedFlash ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              +1 terjual
            </button>
            <div className="flex items-center gap-1 bg-hp-bg border border-hp-border rounded-xl px-1.5 py-1">
              <input
                type="number"
                min={1}
                max={item.stock}
                value={saleQty}
                onChange={(e) => setSaleQty(Math.max(1, Number(e.target.value) || 1))}
                aria-label={`Jumlah terjual ${item.name}`}
                className="w-11 bg-transparent text-center text-xs font-bold text-hp-text outline-none"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => recordSale(saleQty)}
                className="px-2 py-0.5 rounded-lg bg-hp-surface border border-hp-border text-[11px] font-bold text-hp-text-secondary hover:bg-hp-primary hover:text-white hover:border-hp-primary transition-colors"
              >
                Catat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
