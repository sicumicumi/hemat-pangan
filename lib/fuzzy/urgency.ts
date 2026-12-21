/**
 * Penentuan status urgensi Inventaris (Aman / Segera / Kritis / Kedaluwarsa)
 * berbasis fuzzy sisa waktu + hard rule sisa waktu < 0 = Kedaluwarsa.
 */

import { FUZZY_CONFIG } from './config';
import { defuzzifyCentroid, fuzzify } from './core';
import type { UrgencyResult } from './types';

export function evaluateUrgency(remainingDays: number): UrgencyResult {
  if (remainingDays < 0) {
    return {
      status: 'kedaluwarsa',
      label: 'Kedaluwarsa',
      score: 100,
      remainingDays,
      hardRuleApplied: true,
      memberships: { singkat: 1, sedang: 0, panjang: 0 },
    };
  }

  const timeMu = fuzzify(remainingDays, FUZZY_CONFIG.discount.sisaWaktu);
  const { value: score } = defuzzifyCentroid(
    FUZZY_CONFIG.urgency.keluaran,
    {
      kritis: timeMu.singkat,
      segera: timeMu.sedang,
      aman: timeMu.panjang,
    },
    FUZZY_CONFIG.genericCentroidStep
  );

  let status: UrgencyResult['status'];
  let label: string;

  if (score <= FUZZY_CONFIG.urgency.thresholds.amanMax) {
    status = 'aman';
    label = 'Aman';
  } else if (score <= FUZZY_CONFIG.urgency.thresholds.segeraMax) {
    status = 'segera';
    label = 'Segera';
  } else {
    status = 'kritis';
    label = 'Kritis';
  }

  return {
    status,
    label,
    score,
    remainingDays,
    hardRuleApplied: false,
    memberships: timeMu,
  };
}
