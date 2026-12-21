'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Leaf, TrendingDown, TrendingUp, Check } from 'lucide-react';
import type { DashboardSummary } from '@/lib/data';
import { cn, formatKg } from '@/lib/format';

const BAR_COLORS = [
  'bg-hp-safe',
  'bg-hp-warning',
  'bg-hp-critical',
  'bg-hp-reuse',
  'bg-hp-expired',
];

export function InsightsClient({ summary }: { summary: DashboardSummary }) {
  const router = useRouter();
  const [goalKg, setGoalKg] = useState(String(summary.monthlyGoalKg));
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  const maxWeeklyGrams = Math.max(
    ...summary.weeklyWasteSeries.map((w) => w.grams),
    200
  );
  const goalProgress = Math.min(
    100,
    Math.round((summary.savedKg / Math.max(1, summary.monthlyGoalKg)) * 100)
  );
  const zeroWasteProgress = Math.min(
    100,
    Math.round(
      (summary.zeroWasteDaysLast30 / Math.max(1, summary.monthlyZeroWasteDaysGoal)) * 100
    )
  );

  async function saveGoal(e: React.FormEvent) {
    e.preventDefault();
    const numeric = Number(goalKg);
    if (!Number.isFinite(numeric) || numeric <= 0) return;
    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'monthly_goal_kg', value: String(numeric) }),
      });
      if (res.ok) {
        setSavedOk(true);
        router.refresh();
        setTimeout(() => setSavedOk(false), 2000);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-hp-primary mb-1">
          Perkembanganmu
        </p>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-hp-text leading-tight">
          Pantau sisa pangan & target bulanan
        </h2>
        <p className="text-sm text-hp-text-secondary mt-1">
          Pola yang jelas membantumu mengatur ulang jumlah kulakan agar lebih hemat.
        </p>
      </div>

      {/* Ringkasan KPI 3 kolom */}
      <section className="rounded-card bg-hp-surface border border-hp-border shadow-card grid grid-cols-2 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-hp-border">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-bold text-hp-text-muted">30 hari terakhir</p>
          <p className="text-2xl font-extrabold text-hp-text mt-1">
            {formatKg(summary.wastedKgMonth)} kg
          </p>
          <p className="text-[11px] font-semibold text-hp-text-muted mt-0.5">
            makanan terbuang
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-xs font-bold text-hp-text-muted">Dibanding periode lalu</p>
          <p
            className={cn(
              'text-2xl font-extrabold mt-1 inline-flex items-center gap-1',
              summary.wastedTrendPercent <= 0 ? 'text-hp-primary' : 'text-hp-expired'
            )}
          >
            {summary.wastedTrendPercent > 0 ? '+' : ''}
            {summary.wastedTrendPercent}%
            {summary.wastedTrendPercent <= 0 ? (
              <TrendingDown className="w-5 h-5" />
            ) : (
              <TrendingUp className="w-5 h-5" />
            )}
          </p>
          <p className="text-[11px] font-semibold text-hp-text-muted mt-0.5">
            {summary.wastedTrendPercent <= 0 ? 'tren membaik' : 'perlu evaluasi stok'}
          </p>
        </div>

        <div className="col-span-2 sm:col-span-1 p-4 sm:p-5">
          <p className="text-xs font-bold text-hp-text-muted">Hari tanpa sisa</p>
          <p className="text-2xl font-extrabold text-hp-text mt-1">
            {summary.zeroWasteDaysLast30}
          </p>
          <p className="text-[11px] font-semibold text-hp-text-muted mt-0.5">
            dari 30 hari terakhir
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Grafik batang mingguan */}
        <section className="rounded-card bg-hp-surface border border-hp-border shadow-card p-5">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-extrabold text-hp-text">Tren sisa mingguan</h3>
              <p className="text-xs text-hp-text-muted">Berat tindakan “dibuang” dalam gram</p>
            </div>
            <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-hp-safe-bg text-hp-safe">
              7 minggu
            </span>
          </div>

          <div className="h-48 flex items-end justify-between gap-2.5 px-1 pt-6 border-b border-hp-border">
            {summary.weeklyWasteSeries.map((wk) => {
              const heightPct = Math.max(
                wk.grams > 0 ? 10 : 3,
                Math.round((wk.grams / maxWeeklyGrams) * 100)
              );
              return (
                <div
                  key={wk.label}
                  className="flex-1 flex flex-col items-center justify-end h-full gap-1.5"
                >
                  <span className="text-[10px] font-bold text-hp-text-muted">
                    {wk.grams > 0 ? `${wk.grams}g` : '0'}
                  </span>
                  <div
                    className={cn(
                      'w-full max-w-[34px] rounded-t-lg transition-all',
                      wk.isLatest ? 'bg-hp-primary' : 'bg-[#8CB88E]'
                    )}
                    style={{ height: `${heightPct}%` }}
                    title={`${wk.label}: ${wk.grams} gram`}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between gap-2.5 px-1 pt-2">
            {summary.weeklyWasteSeries.map((wk) => (
              <span
                key={wk.label}
                className={cn(
                  'flex-1 text-center text-[11px] font-bold',
                  wk.isLatest ? 'text-hp-primary' : 'text-hp-text-muted'
                )}
              >
                {wk.label}
              </span>
            ))}
          </div>
        </section>

        {/* Paling banyak terbuang per kategori */}
        <section className="rounded-card bg-hp-surface border border-hp-border shadow-card p-5">
          <h3 className="text-base font-extrabold text-hp-text">Paling banyak terbuang</h3>
          <p className="text-xs text-hp-text-muted mb-4">
            Berdasarkan kategori 30 hari terakhir
          </p>

          {summary.wasteByCategory.length === 0 ? (
            <p className="text-sm text-hp-text-muted py-10 text-center">
              Belum ada barang yang dibuang dalam 30 hari terakhir!
            </p>
          ) : (
            <div className="space-y-4">
              {summary.wasteByCategory.map((cat, idx) => (
                <div key={cat.category}>
                  <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                    <span className="text-hp-text">
                      {cat.label}{' '}
                      <span className="text-hp-text-muted font-semibold">
                        ({formatKg(cat.kg)} kg)
                      </span>
                    </span>
                    <span className="text-hp-text">{cat.percent}%</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-hp-surface-muted overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all',
                        BAR_COLORS[idx % BAR_COLORS.length]
                      )}
                      style={{ width: `${Math.max(4, cat.percent)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Target Bulanan (editable, tersimpan di tabel settings) */}
      <section className="rounded-card-lg bg-hp-warning-bg border border-hp-warning-border p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-hp-warning text-white flex items-center justify-center shrink-0">
            <Leaf className="w-6 h-6" strokeWidth={2.4} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-hp-warning-text">
              Target Bulanan (Penyelamatan)
            </p>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mt-0.5">
              <h3 className="text-xl font-extrabold text-hp-text">
                {formatKg(summary.savedKg)} kg dari {summary.monthlyGoalKg} kg
              </h3>
              <span className="text-sm font-extrabold text-hp-warning-text">
                {goalProgress}%
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-white/70 overflow-hidden mt-2">
              <div
                className="h-full rounded-full bg-hp-warning transition-all"
                style={{ width: `${goalProgress}%` }}
              />
            </div>
            <p className="text-xs text-hp-text-secondary mt-2">
              Hari tanpa sisa: {summary.zeroWasteDaysLast30}/{summary.monthlyZeroWasteDaysGoal} hari ({zeroWasteProgress}%)
            </p>
          </div>
        </div>

        <form onSubmit={saveGoal} className="flex flex-wrap items-center gap-2 pt-3 border-t border-hp-warning-border/60">
          <label htmlFor="goal-kg" className="text-xs font-bold text-hp-text-secondary">
            Ubah target bulanan (kg diselamatkan):
          </label>
          <input
            id="goal-kg"
            type="number"
            min={1}
            step={1}
            value={goalKg}
            onChange={(e) => setGoalKg(e.target.value)}
            className="w-24 px-3 py-1.5 rounded-xl bg-white border border-hp-warning-border text-sm font-bold text-hp-text"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-hp-primary text-white text-xs font-extrabold hover:bg-hp-primary-hover disabled:opacity-50"
          >
            {savedOk ? <Check className="w-3.5 h-3.5" /> : null}
            {savedOk ? 'Tersimpan' : 'Simpan target'}
          </button>
        </form>
      </section>
    </div>
  );
}
