'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, AlertCircle, Sliders } from 'lucide-react';
import {
  DISCOUNT_SCENARIOS,
  REUSE_SCENARIOS,
  STORAGE_SCENARIOS,
} from '@/lib/test-scenarios';
import {
  calculateDiscount,
  evaluateReuse,
  evaluateStorage,
  type StockMode,
} from '@/lib/fuzzy';
import type { EmissionFactorRow, ShelfLifeRow } from '@/db/schema';
import { STORAGE_LABELS, CATEGORY_LABELS } from '@/lib/constants';
import { FuzzyTracePanel } from './FuzzyTracePanel';

export function TestPageClient({
  shelfLifeRows,
  emissionRows,
}: {
  shelfLifeRows: ShelfLifeRow[];
  emissionRows: EmissionFactorRow[];
}) {
  // Simulator interaktif Fungsi 1 (Diskon)
  const [simDays, setSimDays] = useState(2);
  const [simStock, setSimStock] = useState(40);
  const [simSales, setSimSales] = useState(5);
  const [simMode, setSimMode] = useState<StockMode>('apa_adanya');

  const simResult = useMemo(
    () =>
      calculateDiscount({
        remainingDays: simDays,
        stock: simStock,
        dailySales: simSales,
        stockMode: simMode,
      }),
    [simDays, simStock, simSales, simMode]
  );

  const discountRuns = DISCOUNT_SCENARIOS.map((sc) => {
    const res = calculateDiscount(sc.input);
    return { sc, res, pass: sc.check(res) };
  });

  const reuseRuns = REUSE_SCENARIOS.map((sc) => {
    const res = evaluateReuse(sc.input);
    return { sc, res, pass: sc.check(res) };
  });

  const storageRuns = STORAGE_SCENARIOS.map((sc) => {
    const res = evaluateStorage(sc.input);
    return { sc, res, pass: sc.check(res) };
  });

  const totalTests = discountRuns.length + reuseRuns.length + storageRuns.length;
  const totalPass =
    discountRuns.filter((r) => r.pass).length +
    reuseRuns.filter((r) => r.pass).length +
    storageRuns.filter((r) => r.pass).length;

  return (
    <div className="space-y-7">
      {/* Ringkasan */}
      <section className="rounded-card-lg bg-hp-surface border border-hp-border shadow-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-hp-reuse">
            Verifikasi Penelitian · Black Box Testing
          </p>
          <h2 className="text-2xl font-extrabold text-hp-text mt-1">
            Uji Mesin Fuzzy Mamdani
          </h2>
          <p className="text-sm text-hp-text-secondary mt-1">
            Memvalidasi 3 contoh aturan dari jurnal serta seluruh aturan keamanan tegas (hard rule).
          </p>
        </div>
        <div
          className={`px-4 py-3 rounded-2xl border text-center ${
            totalPass === totalTests
              ? 'bg-hp-safe-bg border-hp-safe-border text-hp-safe'
              : 'bg-hp-expired-bg border-hp-expired-border text-hp-expired'
          }`}
        >
          <p className="text-2xl font-extrabold leading-none">
            {totalPass}/{totalTests}
          </p>
          <p className="text-[11px] font-bold mt-1">Skenario Lulus</p>
        </div>
      </section>

      {/* Simulator Interaktif */}
      <section className="rounded-card bg-hp-surface border border-hp-border shadow-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-hp-primary" />
            <h3 className="text-base font-extrabold text-hp-text">
              Simulator Interaktif — Fungsi 1 (Diskon)
            </h3>
          </div>
          <select
            value={simMode}
            onChange={(e) => setSimMode(e.target.value as StockMode)}
            aria-label="Mode stok fuzzy"
            className="px-3 py-1.5 rounded-xl bg-hp-bg border border-hp-border text-xs font-bold text-hp-text"
          >
            <option value="apa_adanya">Mode: apa_adanya (sesuai jurnal)</option>
            <option value="hari_stok_habis">Mode: hari_stok_habis (stok / penjualan)</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="text-xs font-bold text-hp-text-secondary">
            Sisa waktu: <span className="text-hp-primary">{simDays} hari</span>
            <input
              type="range"
              min={-2}
              max={14}
              step={0.5}
              value={simDays}
              onChange={(e) => setSimDays(Number(e.target.value))}
              className="w-full mt-1.5 accent-hp-primary"
            />
          </label>
          <label className="text-xs font-bold text-hp-text-secondary">
            Jumlah stok: <span className="text-hp-primary">{simStock} satuan</span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={simStock}
              onChange={(e) => setSimStock(Number(e.target.value))}
              className="w-full mt-1.5 accent-hp-primary"
            />
          </label>
          <label className="text-xs font-bold text-hp-text-secondary">
            Penjualan/hari: <span className="text-hp-primary">{simSales} satuan/hari</span>
            <input
              type="range"
              min={0}
              max={20}
              step={0.5}
              value={simSales}
              onChange={(e) => setSimSales(Number(e.target.value))}
              className="w-full mt-1.5 accent-hp-primary"
            />
          </label>
        </div>

        <div className="rounded-xl bg-hp-bg border border-hp-border p-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-hp-text-muted">Hasil Defuzzifikasi Centroid</p>
            <p className="text-2xl font-extrabold text-hp-primary">
              {simResult.rawPercent}%{' '}
              <span className="text-sm font-bold text-hp-text-secondary">
                ({simResult.headline})
              </span>
            </p>
          </div>
          <p className="text-xs font-semibold text-hp-text-secondary">{simResult.reason}</p>
        </div>

        <FuzzyTracePanel trace={simResult.trace} defaultOpen />
      </section>

      {/* Tabel Fungsi 1: Diskon */}
      <section className="rounded-card bg-hp-surface border border-hp-border shadow-card p-5 space-y-3">
        <h3 className="text-base font-extrabold text-hp-text">
          Skenario Fungsi 1 — Diskon (3 contoh jurnal + hard rule)
        </h3>
        <div className="space-y-3">
          {discountRuns.map(({ sc, res, pass }) => (
            <div key={sc.id} className="rounded-xl border border-hp-border p-3.5 bg-hp-bg/50">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-extrabold text-hp-primary mr-2">{sc.id}</span>
                  <span className="text-sm font-extrabold text-hp-text">{sc.label}</span>
                  <p className="text-xs text-hp-text-muted mt-0.5">
                    Sumber: {sc.source} · Masukan: sisa={sc.input.remainingDays} hari, stok={sc.input.stock}, penjualan={sc.input.dailySales ?? 'kosong'}
                    {sc.input.contamination ? `, kontaminasi=${sc.input.contamination}` : ''}
                  </p>
                </div>
                <PassBadge pass={pass} />
              </div>
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <p>
                  <span className="font-bold text-hp-text-muted">Diharapkan: </span>
                  <span className="font-semibold text-hp-text">{sc.expected}</span>
                </p>
                <p>
                  <span className="font-bold text-hp-text-muted">Aktual: </span>
                  <span className="font-extrabold text-hp-text">
                    {res.eligible ? `${res.rawPercent}% (${res.category})` : res.headline}
                  </span>
                </p>
              </div>
              <FuzzyTracePanel trace={res.trace} />
            </div>
          ))}
        </div>
      </section>

      {/* Tabel Fungsi 2: Guna Ulang */}
      <section className="rounded-card bg-hp-surface border border-hp-border shadow-card p-5 space-y-3">
        <h3 className="text-base font-extrabold text-hp-text">
          Skenario Fungsi 2 — Guna Ulang & Hard Rule Keamanan
        </h3>
        <div className="space-y-3">
          {reuseRuns.map(({ sc, res, pass }) => (
            <div key={sc.id} className="rounded-xl border border-hp-border p-3.5 bg-hp-bg/50">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-extrabold text-hp-reuse mr-2">{sc.id}</span>
                  <span className="text-sm font-extrabold text-hp-text">{sc.label}</span>
                  <p className="text-xs text-hp-text-muted mt-0.5">
                    {sc.source} · {CATEGORY_LABELS[sc.input.category]}, sisa={sc.input.remainingDays} hari, kondisi={sc.input.physicalCondition}, kontaminasi={sc.input.contamination}
                  </p>
                </div>
                <PassBadge pass={pass} />
              </div>
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <p>
                  <span className="font-bold text-hp-text-muted">Diharapkan: </span>
                  <span className="font-semibold text-hp-text">{sc.expected}</span>
                </p>
                <p>
                  <span className="font-bold text-hp-text-muted">Aktual: </span>
                  <span className="font-extrabold text-hp-text">
                    {res.safetyLevel.toUpperCase()} — {res.headline} (konsumsi: {res.allowHumanConsumption ? 'ya' : 'tidak'})
                  </span>
                </p>
              </div>
              <FuzzyTracePanel trace={res.trace} />
            </div>
          ))}
        </div>
      </section>

      {/* Tabel Fungsi 3: Penyimpanan */}
      <section className="rounded-card bg-hp-surface border border-hp-border shadow-card p-5 space-y-3">
        <h3 className="text-base font-extrabold text-hp-text">
          Skenario Fungsi 3 — Evaluasi Penyimpanan
        </h3>
        <div className="space-y-3">
          {storageRuns.map(({ sc, res, pass }) => (
            <div key={sc.id} className="rounded-xl border border-hp-border p-3.5 bg-hp-bg/50">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-extrabold text-hp-warning-text mr-2">{sc.id}</span>
                  <span className="text-sm font-extrabold text-hp-text">{sc.label}</span>
                  <p className="text-xs text-hp-text-muted mt-0.5">
                    {sc.source} · {STORAGE_LABELS[sc.input.storageType]}, suhu manual={sc.input.manualTempC ?? 'default'}, lama={sc.input.storageDays ?? 'kosong'}/{sc.input.maxShelfDays ?? 'kosong'} hari
                  </p>
                </div>
                <PassBadge pass={pass} />
              </div>
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <p>
                  <span className="font-bold text-hp-text-muted">Diharapkan: </span>
                  <span className="font-semibold text-hp-text">{sc.expected}</span>
                </p>
                <p>
                  <span className="font-bold text-hp-text-muted">Aktual: </span>
                  <span className="font-extrabold text-hp-text">
                    {res.label} ({res.usedTempC}°C)
                  </span>
                </p>
              </div>
              <FuzzyTracePanel trace={res.trace} />
            </div>
          ))}
        </div>
      </section>

      {/* Status verifikasi referensi shelf_life & emission_factors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-card bg-hp-surface border border-hp-border shadow-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle className="w-4 h-4 text-hp-warning-text" />
            <h3 className="text-sm font-extrabold text-hp-text">
              Referensi Umur Simpan (shelf_life)
            </h3>
          </div>
          <div className="overflow-x-auto max-h-72 overflow-y-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-hp-text-muted border-b border-hp-border">
                <tr>
                  <th className="py-1.5 pr-2">Jenis</th>
                  <th className="py-1.5 pr-2">Simpan</th>
                  <th className="py-1.5 pr-2">Hari</th>
                  <th className="py-1.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hp-border/60">
                {shelfLifeRows.map((row) => (
                  <tr key={row.id}>
                    <td className="py-1.5 pr-2 font-semibold">{row.food_type.replace(/_/g, ' ')}</td>
                    <td className="py-1.5 pr-2">{STORAGE_LABELS[row.storage_type]}</td>
                    <td className="py-1.5 pr-2 font-bold">{row.shelf_days}</td>
                    <td className="py-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-hp-warning-bg text-hp-warning-text font-bold text-[10px]">
                        {row.verified ? 'Terverifikasi' : 'perlu diverifikasi'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-card bg-hp-surface border border-hp-border shadow-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle className="w-4 h-4 text-hp-warning-text" />
            <h3 className="text-sm font-extrabold text-hp-text">
              Faktor Emisi CO₂ (emission_factors)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-hp-text-muted border-b border-hp-border">
                <tr>
                  <th className="py-1.5 pr-2">Kategori</th>
                  <th className="py-1.5 pr-2">kg CO₂e / kg</th>
                  <th className="py-1.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hp-border/60">
                {emissionRows.map((row) => (
                  <tr key={row.id}>
                    <td className="py-1.5 pr-2 font-semibold">
                      {CATEGORY_LABELS[row.category as keyof typeof CATEGORY_LABELS] ?? row.category}
                    </td>
                    <td className="py-1.5 pr-2 font-bold">{row.kg_co2e_per_kg}</td>
                    <td className="py-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-hp-warning-bg text-hp-warning-text font-bold text-[10px]">
                        {row.verified ? 'Terverifikasi' : 'perlu diverifikasi'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

function PassBadge({ pass }: { pass: boolean }) {
  return pass ? (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-hp-safe-bg border border-hp-safe-border text-hp-safe text-xs font-extrabold shrink-0">
      <CheckCircle2 className="w-3.5 h-3.5" />
      LULUS
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-hp-expired-bg border border-hp-expired-border text-hp-expired text-xs font-extrabold shrink-0">
      <XCircle className="w-3.5 h-3.5" />
      GAGAL
    </span>
  );
}
