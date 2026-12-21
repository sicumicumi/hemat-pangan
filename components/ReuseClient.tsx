'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Recycle,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Check,
  Info,
  Sprout,
  Utensils,
  Trash2,
} from 'lucide-react';
import type { EnrichedItem } from '@/lib/data';
import type { ReuseIdeaRow } from '@/db/schema';
import { SAFETY_LABELS } from '@/lib/fuzzy';
import { cn } from '@/lib/format';
import { FoodIcon } from './FoodIcon';
import { SafetyBadge, UrgencyBadge } from './StatusBadge';
import { FuzzyTracePanel } from './FuzzyTracePanel';

export function ReuseClient({
  items,
  allIdeas,
}: {
  items: EnrichedItem[];
  allIdeas: ReuseIdeaRow[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [expandedIdea, setExpandedIdea] = useState<number | null>(null);

  // Tampilkan otomatis barang kedaluwarsa, terkontaminasi, atau kondisinya mulai menurun/busuk
  const priorityItems = items.filter(
    (it) =>
      it.status === 'aktif' &&
      (it.remainingDays < 0 ||
        it.remainingDays <= 2 ||
        it.physical_condition !== 'baik' ||
        it.contamination !== 'tidak')
  );

  async function recordReuseAction(
    item: EnrichedItem,
    type: 'diolah' | 'dikomposkan' | 'dibuang'
  ) {
    setBusyId(item.id);
    try {
      const res = await fetch('/api/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_id: item.id,
          type,
          quantity: Math.max(1, item.stock),
          reduce_stock: true,
        }),
      });
      if (res.ok) {
        const verb =
          type === 'diolah'
            ? 'ditandai diolah ulang'
            : type === 'dikomposkan'
              ? 'ditandai dikomposkan'
              : 'dicatat dibuang sesuai prosedur';
        setToast(`${item.name} ${verb}.`);
        router.refresh();
        setTimeout(() => setToast(null), 3500);
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Hero Banner Teal (#00838F) terpisah dari warna urgensi */}
      <section className="rounded-card-lg bg-hp-reuse-bg border border-hp-reuse-border p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm">
            <Recycle className="w-6 h-6 sm:w-7 sm:h-7 text-hp-reuse" strokeWidth={2.2} />
          </div>
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-hp-reuse mb-1">
              Sebelum kamu membuangnya
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-hp-text leading-tight">
              Mungkin masih ada kegunaan lain
            </h2>
            <p className="text-sm text-hp-text-secondary mt-1 max-w-2xl">
              Evaluasi menggunakan aturan keamanan tegas (hard rule) terlebih dahulu, lalu logika Fuzzy Mamdani memilih antara olah ulang atau kompos.
            </p>
          </div>
        </div>
      </section>

      {/* Disclaimer Wajib */}
      <div className="rounded-xl bg-hp-surface border border-hp-reuse-border p-3.5 flex items-start gap-2.5 text-xs text-hp-text-secondary">
        <Info className="w-4 h-4 text-hp-reuse shrink-0 mt-0.5" />
        <p className="font-semibold leading-relaxed">
          <span className="font-extrabold text-hp-text">Catatan keamanan penting: </span>
          Ini panduan umum; keputusan akhir ada pada Anda. Aplikasi ini tidak menjamin suatu makanan aman dikonsumsi.
        </p>
      </div>

      {/* Panduan keamanan (ikon + teks, BUKAN hanya warna) */}
      <section className="rounded-card bg-hp-surface border border-hp-border shadow-card p-4">
        <h3 className="text-sm font-extrabold text-hp-text mb-3">Panduan tingkat keamanan</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-bold">
          <div className="flex items-center gap-2 rounded-xl bg-hp-safe-bg border border-hp-safe-border text-hp-safe px-3 py-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{SAFETY_LABELS.hijau}</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-hp-warning-bg border border-hp-warning-border text-hp-warning-text px-3 py-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{SAFETY_LABELS.kuning}</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-hp-expired-bg border border-hp-expired-border text-hp-expired px-3 py-2">
            <ShieldX className="w-4 h-4 shrink-0" />
            <span>{SAFETY_LABELS.merah}</span>
          </div>
        </div>
      </section>

      {toast && (
        <div className="p-3.5 rounded-xl bg-hp-reuse-bg border border-hp-reuse-border text-sm font-bold text-hp-reuse flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* Barang yang perlu keputusan Guna Ulang */}
      <section>
        <div className="mb-3">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-hp-expired">
            Otomatis muncul dari inventaris
          </p>
          <h3 className="text-xl font-extrabold text-hp-text">
            Barang yang perlu keputusan ({priorityItems.length})
          </h3>
        </div>

        {priorityItems.length === 0 ? (
          <div className="rounded-card bg-hp-surface border border-hp-border p-8 text-center">
            <p className="font-extrabold text-hp-text">Tidak ada barang kedaluwarsa atau menurun</p>
            <p className="text-xs text-hp-text-muted mt-1">
              Stokmu sedang terawat baik!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {priorityItems.map((item) => {
              const primaryIdea = item.matchedReuseIdeas[0];
              return (
                <article
                  key={item.id}
                  className={cn(
                    'rounded-card bg-hp-surface border shadow-card p-5 flex flex-col',
                    item.reuse.safetyLevel === 'merah'
                      ? 'border-hp-expired-border'
                      : 'border-hp-reuse-border/80'
                  )}
                >
                  <div className="flex items-start gap-3">
                    <FoodIcon name={item.name} category={item.category as never} />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                          href={`/inventaris/${item.id}`}
                          className="font-extrabold text-base text-hp-text hover:text-hp-reuse truncate"
                        >
                          {item.name}
                        </Link>
                        <UrgencyBadge status={item.urgency.status} />
                      </div>
                      <div className="mt-1.5">
                        <SafetyBadge
                          level={item.reuse.safetyLevel}
                          label={item.reuse.safetyLabel}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Tiga info utama: bisa dijadikan apa, langkah singkat, alasan keamanan */}
                  <div className="mt-4 rounded-xl bg-hp-bg border border-hp-border p-3.5 space-y-2">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-hp-reuse">
                      Rekomendasi utama
                    </p>
                    <p className="text-sm font-extrabold text-hp-text">
                      {primaryIdea ? primaryIdea.idea : item.reuse.headline}
                    </p>
                    <p className="text-xs text-hp-text-secondary leading-relaxed">
                      {primaryIdea ? primaryIdea.short_steps : item.reuse.reason}
                    </p>
                  </div>

                  {/* Tombol konfirmasi tindakan */}
                  <div className="mt-3.5 flex flex-wrap gap-2">
                    {item.reuse.decision === 'olah_ulang' && item.reuse.allowHumanConsumption && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => recordReuseAction(item, 'diolah')}
                        className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-hp-reuse text-white text-xs font-extrabold hover:bg-hp-reuse-hover disabled:opacity-50"
                      >
                        <Utensils className="w-3.5 h-3.5" />
                        Tandai diolah
                      </button>
                    )}
                    {item.reuse.decision === 'kompos' && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => recordReuseAction(item, 'dikomposkan')}
                        className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-hp-warning-bg border border-hp-warning-border text-hp-warning-text text-xs font-extrabold hover:opacity-90 disabled:opacity-50"
                      >
                        <Sprout className="w-3.5 h-3.5" />
                        Tandai kompos
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => recordReuseAction(item, 'dibuang')}
                      className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-hp-expired-bg border border-hp-expired-border text-hp-expired text-xs font-extrabold hover:opacity-90 disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Buang aman
                    </button>
                  </div>

                  <FuzzyTracePanel trace={item.reuse.trace} />
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Katalog panduan ide guna ulang awal */}
      <section>
        <div className="mb-3">
          <h3 className="text-lg font-extrabold text-hp-text">Pustaka panduan guna ulang</h3>
          <p className="text-xs text-hp-text-muted">
            Contoh awal dari tabel <code className="px-1 rounded bg-hp-surface-muted">reuse_ideas</code> (perlu diverifikasi).
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {allIdeas.map((idea) => {
            const open = expandedIdea === idea.id;
            return (
              <div
                key={idea.id}
                className="rounded-card bg-hp-surface border border-hp-border shadow-card p-4 flex flex-col"
              >
                <div className="mb-2">
                  <SafetyBadge level={idea.safety_level} />
                </div>
                <h4 className="font-extrabold text-sm text-hp-text">{idea.name}</h4>
                <p className="text-xs font-bold text-hp-reuse mt-1">{idea.idea}</p>
                <p
                  className={cn(
                    'text-xs text-hp-text-secondary mt-2 leading-relaxed',
                    !open && 'line-clamp-2'
                  )}
                >
                  {idea.short_steps}
                </p>
                <button
                  type="button"
                  onClick={() => setExpandedIdea(open ? null : idea.id)}
                  className="mt-2 self-start text-xs font-extrabold text-hp-reuse hover:underline"
                >
                  {open ? 'Tutup langkah' : 'Lihat langkah lengkap >'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
