/**
 * Fungsi 1: Mesin Fuzzy Mamdani untuk Saran Diskon.
 * Mendukung saklar mode stok: 'apa_adanya' (default sesuai jurnal) dan 'hari_stok_habis'.
 */

import { FUZZY_CONFIG } from './config';
import { defuzzifyCentroid, fuzzify, round2, round4 } from './core';
import type {
  ActiveRuleTrace,
  DiscountInput,
  DiscountLabel,
  DiscountResult,
  FuzzyTrace,
} from './types';

export function calculateDiscount(input: DiscountInput): DiscountResult {
  const stockModeUsed = input.stockMode ?? FUZZY_CONFIG.stockMode;
  const status = input.status ?? 'aktif';
  const contamination = input.contamination ?? 'tidak';
  const physicalCondition = input.physicalCondition ?? 'baik';

  // Aturan tegas kelayakan diskon: hanya barang aktif, belum kedaluwarsa, tidak busuk, tidak terkontaminasi
  if (status !== 'aktif') {
    return ineligibleResult(
      stockModeUsed,
      input.stock,
      `Barang berstatus "${status}" sehingga tidak memerlukan saran diskon.`
    );
  }

  if (input.remainingDays < 0) {
    return ineligibleResult(
      stockModeUsed,
      input.stock,
      'Barang sudah melewati tanggal kedaluwarsa. Jangan didiskon untuk dijual; cek tab Guna Ulang.'
    );
  }

  if (contamination !== 'tidak') {
    return ineligibleResult(
      stockModeUsed,
      input.stock,
      `Terindikasi kontaminasi (${contamination}). Barang tidak boleh dijual dengan diskon; periksa keamanan pangan.`
    );
  }

  if (physicalCondition === 'busuk') {
    return ineligibleResult(
      stockModeUsed,
      input.stock,
      'Kondisi fisik busuk. Jangan dijual atau didiskon; buang sesuai prosedur.'
    );
  }

  if (input.stock <= 0) {
    return ineligibleResult(stockModeUsed, 0, 'Stok habis (0 satuan). Tidak ada barang yang perlu didiskon.');
  }

  // Jangan menebak jika riwayat penjualan & estimasi harian kosong
  if (input.dailySales === null || Number.isNaN(input.dailySales) || input.dailySales < 0) {
    return {
      eligible: false,
      rawPercent: 0,
      recommendedPercent: 0,
      category: 'tidak_berlaku',
      headline: 'Data penjualan belum lengkap',
      reason: 'Lengkapi estimasi penjualan harian atau catat riwayat penjualan agar fuzzy dapat menghitung saran diskon.',
      needsData: true,
      stockModeUsed,
      effectiveStockValue: input.stock,
      trace: null,
    };
  }

  // Hitung nilai stok efektif sesuai saklar mode konfigurasi
  const dailySalesSafe = Math.max(input.dailySales, 0);
  const stockVar =
    stockModeUsed === 'hari_stok_habis'
      ? FUZZY_CONFIG.discount.stokHariHabis
      : FUZZY_CONFIG.discount.stok;

  const effectiveStockValue =
    stockModeUsed === 'hari_stok_habis'
      ? dailySalesSafe > 0
        ? round2(input.stock / dailySalesSafe)
        : stockVar.universe[1]
      : input.stock;

  // 1. FUZZIFIKASI
  const timeMu = fuzzify(input.remainingDays, FUZZY_CONFIG.discount.sisaWaktu);
  const stockMu = fuzzify(effectiveStockValue, stockVar);
  const demandMu = fuzzify(dailySalesSafe, FUZZY_CONFIG.discount.permintaan);

  // 2. EVALUASI 27 ATURAN & INFERENSI (MIN untuk AND)
  const consequentStrengths: Partial<Record<DiscountLabel, number>> = {};
  const activeRules: ActiveRuleTrace[] = [];

  for (const rule of FUZZY_CONFIG.discountRules) {
    const muTime = timeMu[rule.if.sisaWaktu];
    const muStock = stockMu[rule.if.stok];
    const muDemand = demandMu[rule.if.permintaan];
    const alpha = round4(Math.min(muTime, muStock, muDemand));

    if (alpha > 0) {
      activeRules.push({
        ruleId: rule.id,
        condition: `Sisa ${rule.if.sisaWaktu} (${muTime}) DAN Stok ${rule.if.stok} (${muStock}) DAN Permintaan ${rule.if.permintaan} (${muDemand})`,
        consequent: `Diskon ${rule.then}`,
        alpha,
        note: rule.note,
      });

      const prev = consequentStrengths[rule.then] ?? 0;
      if (alpha > prev) {
        consequentStrengths[rule.then] = alpha;
      }
    }
  }

  // 3. AGREGASI (MAX) & 4. DEFUZZIFIKASI (CENTROID)
  const { value: rawPercent, samples } = defuzzifyCentroid(
    FUZZY_CONFIG.discount.keluaran,
    consequentStrengths,
    FUZZY_CONFIG.discountCentroidStep
  );

  // Urutkan aturan aktif berdasarkan kekuatan tembak terbesar agar mudah dibaca
  activeRules.sort((a, b) => b.alpha - a.alpha);

  const recommendedPercent =
    rawPercent < FUZZY_CONFIG.minActionableDiscountPercent
      ? 0
      : Math.min(50, Math.round(rawPercent / 5) * 5);

  const category = classifyDiscount(rawPercent);
  const headline =
    rawPercent < FUZZY_CONFIG.minActionableDiscountPercent
      ? 'Belum perlu diskon'
      : `Saran diskon ${recommendedPercent}%`;

  const stockDetail =
    stockModeUsed === 'hari_stok_habis'
      ? `stok ${input.stock} (≈ ${effectiveStockValue} hari habis)`
      : `stok ${input.stock}`;
  const reason = `Sisa ${input.remainingDays} hari, ${stockDetail}, rata-rata terjual ${round2(dailySalesSafe)}/hari`;

  const trace: FuzzyTrace = {
    method: 'Mamdani (MIN-MAX, Centroid)',
    inputs: {
      sisaWaktu: {
        value: round2(input.remainingDays),
        unit: FUZZY_CONFIG.discount.sisaWaktu.unit,
        memberships: timeMu,
      },
      [stockModeUsed === 'hari_stok_habis' ? 'hariStokHabis' : 'stok']: {
        value: round2(effectiveStockValue),
        unit: stockVar.unit,
        memberships: stockMu,
      },
      permintaan: {
        value: round2(dailySalesSafe),
        unit: FUZZY_CONFIG.discount.permintaan.unit,
        memberships: demandMu,
      },
    },
    activeRules,
    outputVariable: FUZZY_CONFIG.discount.keluaran.label,
    outputUnit: FUZZY_CONFIG.discount.keluaran.unit,
    aggregatedSamples: samples,
    defuzzifiedValue: rawPercent,
    hardRuleTriggered: null,
  };

  return {
    eligible: true,
    rawPercent,
    recommendedPercent,
    category,
    headline,
    reason,
    needsData: false,
    stockModeUsed,
    effectiveStockValue,
    trace,
  };
}

/**
 * Hitung proyeksi diskon "hari ini" dan "besok" (sisa waktu - 1 hari)
 * menggunakan fungsi fuzzy yang sama persis (bukan angka karangan).
 */
export function calculateDiscountTodayAndTomorrow(input: DiscountInput): {
  today: DiscountResult;
  tomorrow: DiscountResult;
} {
  const today = calculateDiscount(input);
  const tomorrow = calculateDiscount({
    ...input,
    remainingDays: input.remainingDays - 1,
  });
  return { today, tomorrow };
}

function classifyDiscount(percent: number): DiscountLabel {
  if (percent < 17) return 'rendah';
  if (percent < 34) return 'sedang';
  return 'tinggi';
}

function ineligibleResult(
  stockModeUsed: DiscountInput['stockMode'] & string,
  stock: number,
  reason: string
): DiscountResult {
  return {
    eligible: false,
    rawPercent: 0,
    recommendedPercent: 0,
    category: 'tidak_berlaku',
    headline: 'Tidak disarankan didiskon',
    reason,
    needsData: false,
    stockModeUsed,
    effectiveStockValue: stock,
    trace: {
      method: 'Mamdani (MIN-MAX, Centroid)',
      inputs: {},
      activeRules: [],
      outputVariable: FUZZY_CONFIG.discount.keluaran.label,
      outputUnit: FUZZY_CONFIG.discount.keluaran.unit,
      aggregatedSamples: [],
      defuzzifiedValue: 0,
      hardRuleTriggered: reason,
    },
  };
}
