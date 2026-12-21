/**
 * Fungsi matematika inti untuk mesin Fuzzy Mamdani:
 * - Fuzzifikasi (trapesium & segitiga)
 * - Operator AND (MIN)
 * - Agregasi (MAX)
 * - Defuzzifikasi Centroid (diskretisasi)
 */

import type { AggregatedPoint, FuzzyVariableConfig, MembershipFunction } from './types';

/** Batasi nilai x agar tetap berada pada semesta pembicaraan [min, max]. */
export function clamp(x: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, x));
}

/** Hitung derajat keanggotaan μ(x) untuk fungsi trapesium atau segitiga. */
export function evaluateMF(x: number, mf: MembershipFunction): number {
  if (mf.type === 'trapezoid') {
    const [a, b, c, d] = mf.params;
    if (x < a || x > d) return 0;
    if (x >= b && x <= c) return 1;
    if (x >= a && x < b) {
      return b === a ? 1 : (x - a) / (b - a);
    }
    // x > c && x <= d
    return d === c ? 1 : (d - x) / (d - c);
  }

  // Segitiga (triangle)
  const [a, b, c] = mf.params;
  if (x <= a || x >= c) return 0;
  if (x === b) return 1;
  if (x > a && x < b) {
    return b === a ? 1 : (x - a) / (b - a);
  }
  return c === b ? 1 : (c - x) / (c - b);
}

/** Fuzzifikasi satu nilai tegas (crisp) ke seluruh himpunan dalam variabel linguistik. */
export function fuzzify<TLabel extends string>(
  rawValue: number,
  variable: FuzzyVariableConfig<TLabel>
): Record<TLabel, number> {
  const [min, max] = variable.universe;
  const x = clamp(rawValue, min, max);
  const result = {} as Record<TLabel, number>;
  for (const label of Object.keys(variable.sets) as TLabel[]) {
    result[label] = round4(evaluateMF(x, variable.sets[label]));
  }
  return result;
}

/**
 * Agregasi MAX dan Defuzzifikasi Centroid secara diskret:
 *   z* = Σ (x_i * μ_agg(x_i)) / Σ μ_agg(x_i)
 */
export function defuzzifyCentroid<TLabel extends string>(
  outputVar: FuzzyVariableConfig<TLabel>,
  consequentStrengths: Partial<Record<TLabel, number>>,
  step: number
): { value: number; samples: AggregatedPoint[] } {
  const [min, max] = outputVar.universe;
  let numerator = 0;
  let denominator = 0;
  const samples: AggregatedPoint[] = [];

  // Hindari akumulasi error floating point dengan indeks integer
  const totalSteps = Math.round((max - min) / step);
  for (let i = 0; i <= totalSteps; i++) {
    const x = round4(min + i * step);
    let muAgg = 0;

    for (const label of Object.keys(consequentStrengths) as TLabel[]) {
      const alpha = consequentStrengths[label] ?? 0;
      if (alpha <= 0) continue;
      // Implikasi MIN (clipping)
      const clipped = Math.min(alpha, evaluateMF(x, outputVar.sets[label]));
      // Agregasi MAX
      if (clipped > muAgg) {
        muAgg = clipped;
      }
    }

    numerator += x * muAgg;
    denominator += muAgg;

    // Simpan titik sampel yang cukup ringkas untuk UI transparansi (maks ~51 titik)
    const sampleStride = Math.max(1, Math.floor(totalSteps / 50));
    if (i % sampleStride === 0 || i === totalSteps) {
      samples.push({ x: round2(x), mu: round4(muAgg) });
    }
  }

  const value = denominator === 0 ? 0 : numerator / denominator;
  return {
    value: round2(value),
    samples,
  };
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}
