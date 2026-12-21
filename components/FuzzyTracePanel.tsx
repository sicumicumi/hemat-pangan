'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, Calculator, ShieldAlert } from 'lucide-react';
import type { FuzzyTrace } from '@/lib/fuzzy';

export function FuzzyTracePanel({
  trace,
  title = 'Lihat perhitungan fuzzy',
  defaultOpen = false,
}: {
  trace: FuzzyTrace | null;
  title?: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  if (!trace) return null;

  const hasInputs = Object.keys(trace.inputs).length > 0;
  const maxX =
    trace.aggregatedSamples.length > 0
      ? Math.max(...trace.aggregatedSamples.map((p) => p.x), 1)
      : 50;

  // Bangun polyline SVG untuk visualisasi agregasi MAX & garis centroid
  const chartW = 280;
  const chartH = 74;
  const padL = 8;
  const padR = 8;
  const padT = 8;
  const padB = 14;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const points = trace.aggregatedSamples
    .map((p) => {
      const px = padL + (p.x / maxX) * plotW;
      const py = padT + (1 - Math.min(1, p.mu)) * plotH;
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(' ');
  const areaPoints = points
    ? `${padL},${padT + plotH} ${points} ${padL + plotW},${padT + plotH}`
    : '';
  const centroidX = padL + (Math.min(trace.defuzzifiedValue, maxX) / maxX) * plotW;

  return (
    <div className="mt-3 rounded-xl border border-hp-border bg-hp-bg/70 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-3.5 py-2.5 text-left text-xs font-bold text-hp-text-secondary hover:bg-hp-surface-muted/70 transition-colors"
        aria-expanded={open}
      >
        <span className="inline-flex items-center gap-1.5">
          <Calculator className="w-3.5 h-3.5 text-hp-primary" />
          {title}
        </span>
        {open ? (
          <ChevronUp className="w-4 h-4 shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 shrink-0" />
        )}
      </button>

      {open && (
        <div className="px-3.5 pb-3.5 pt-2 border-t border-hp-border space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-hp-text-muted">
            <span>Metode: {trace.method}</span>
            <span className="font-bold text-hp-text">
              Hasil Centroid: {trace.defuzzifiedValue} {trace.outputUnit}
            </span>
          </div>

          {trace.hardRuleTriggered && (
            <div className="flex items-start gap-2 rounded-lg bg-hp-expired-bg border border-hp-expired-border px-3 py-2 text-hp-expired">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Aturan Keamanan Tegas (Hard Rule) Aktif</p>
                <p className="text-[11px] opacity-90">{trace.hardRuleTriggered}</p>
              </div>
            </div>
          )}

          {hasInputs && (
            <div>
              <p className="font-bold text-hp-text mb-1.5">1. Derajat Keanggotaan Masukan (μ)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {Object.entries(trace.inputs).map(([key, info]) => (
                  <div
                    key={key}
                    className="rounded-lg bg-hp-surface border border-hp-border px-2.5 py-2"
                  >
                    <p className="font-bold text-hp-text capitalize mb-1">
                      {key.replace(/([A-Z])/g, ' $1')}:{' '}
                      <span className="text-hp-primary">
                        {info.value} {info.unit}
                      </span>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {Object.entries(info.memberships).map(([setName, mu]) => (
                        <span
                          key={setName}
                          className={`px-1.5 py-0.5 rounded text-[11px] font-semibold ${
                            mu > 0
                              ? 'bg-hp-primary-light text-hp-primary'
                              : 'bg-hp-surface-muted text-hp-text-muted'
                          }`}
                        >
                          {setName}: {mu}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {trace.activeRules.length > 0 && (
            <div>
              <p className="font-bold text-hp-text mb-1.5">
                2. Aturan Aktif & Kekuatan Tembak (α = MIN)
              </p>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {trace.activeRules.map((r) => (
                  <div
                    key={r.ruleId}
                    className="rounded-lg bg-hp-surface border border-hp-border px-2.5 py-1.5 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="font-extrabold text-hp-primary mr-1.5">{r.ruleId}</span>
                      <span className="text-hp-text-secondary">JIKA {r.condition}</span>
                      <span className="text-hp-text font-semibold"> → {r.consequent}</span>
                    </div>
                    <span className="shrink-0 px-1.5 py-0.5 rounded bg-hp-reuse-soft text-hp-reuse font-bold">
                      α={r.alpha}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {areaPoints && (
            <div>
              <p className="font-bold text-hp-text mb-1">
                3. Agregasi MAX & Defuzzifikasi Centroid ({trace.outputVariable})
              </p>
              <div className="rounded-lg bg-hp-surface border border-hp-border p-2">
                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="w-full h-20 overflow-visible"
                  role="img"
                  aria-label={`Kurva agregasi fuzzy dengan titik centroid ${trace.defuzzifiedValue}`}
                >
                  <line
                    x1={padL}
                    y1={padT + plotH}
                    x2={padL + plotW}
                    y2={padT + plotH}
                    stroke="#E6E1D3"
                    strokeWidth="1"
                  />
                  <polygon points={areaPoints} fill="rgba(46, 125, 50, 0.18)" />
                  <polyline
                    points={points}
                    fill="none"
                    stroke="#2E7D32"
                    strokeWidth="2"
                  />
                  <line
                    x1={centroidX}
                    y1={padT - 2}
                    x2={centroidX}
                    y2={padT + plotH}
                    stroke="#E65100"
                    strokeWidth="2"
                    strokeDasharray="3 2"
                  />
                  <text
                    x={padL}
                    y={chartH - 2}
                    fontSize="9"
                    fill="#7B877D"
                  >
                    0
                  </text>
                  <text
                    x={padL + plotW}
                    y={chartH - 2}
                    fontSize="9"
                    fill="#7B877D"
                    textAnchor="end"
                  >
                    {maxX} {trace.outputUnit}
                  </text>
                  <text
                    x={Math.min(Math.max(centroidX, padL + 24), padL + plotW - 24)}
                    y={padT - 1}
                    fontSize="9"
                    fontWeight="bold"
                    fill="#E65100"
                    textAnchor="middle"
                  >
                    {trace.defuzzifiedValue}
                  </text>
                </svg>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
