/**
 * Fungsi 3: Mesin Fuzzy Mamdani untuk Info & Risiko Penyimpanan.
 * Sistem TIDAK memperpanjang tanggal kedaluwarsa dan TIDAK PERNAH menyatakan
 * makanan "pasti aman" (selalu gunakan frasa "sesuai panduan").
 */

import { FUZZY_CONFIG } from './config';
import { defuzzifyCentroid, fuzzify, round2, round4 } from './core';
import type { ActiveRuleTrace, FuzzyTrace, StorageInput, StorageResult } from './types';

interface StorageRule {
  id: string;
  if: {
    rasioDurasi: 'pendek' | 'mendekati' | 'melebihi';
    penyimpanganSuhu: 'sesuai' | 'sedang' | 'jauh';
  };
  then: 'sesuai_panduan' | 'segera_konsumsi' | 'periksa_keamanan';
  note: string;
}

const STORAGE_RULES: readonly StorageRule[] = [
  { id: 'S01', if: { rasioDurasi: 'pendek', penyimpanganSuhu: 'sesuai' }, then: 'sesuai_panduan', note: 'Durasi singkat dan suhu sesuai panduan' },
  { id: 'S02', if: { rasioDurasi: 'pendek', penyimpanganSuhu: 'sedang' }, then: 'segera_konsumsi', note: 'Suhu agak menyimpang; perketat pemantauan' },
  { id: 'S03', if: { rasioDurasi: 'pendek', penyimpanganSuhu: 'jauh' }, then: 'periksa_keamanan', note: 'Penyimpangan suhu besar meski baru disimpan' },
  { id: 'S04', if: { rasioDurasi: 'mendekati', penyimpanganSuhu: 'sesuai' }, then: 'segera_konsumsi', note: 'Mendekati batas simpan panduan' },
  { id: 'S05', if: { rasioDurasi: 'mendekati', penyimpanganSuhu: 'sedang' }, then: 'segera_konsumsi', note: 'Hampir mencapai batas & suhu kurang ideal' },
  { id: 'S06', if: { rasioDurasi: 'mendekati', penyimpanganSuhu: 'jauh' }, then: 'periksa_keamanan', note: 'Periksa keamanan sebelum digunakan' },
  { id: 'S07', if: { rasioDurasi: 'melebihi', penyimpanganSuhu: 'sesuai' }, then: 'periksa_keamanan', note: 'Durasi melebihi batas panduan' },
  { id: 'S08', if: { rasioDurasi: 'melebihi', penyimpanganSuhu: 'sedang' }, then: 'periksa_keamanan', note: 'Melebihi batas simpan dengan suhu menyimpang' },
  { id: 'S09', if: { rasioDurasi: 'melebihi', penyimpanganSuhu: 'jauh' }, then: 'periksa_keamanan', note: 'Risiko tertinggi: durasi & suhu tidak sesuai panduan' },
];

export function evaluateStorage(input: StorageInput): StorageResult {
  const hasManualTemp =
    typeof input.manualTempC === 'number' && !Number.isNaN(input.manualTempC);
  const usedTempC = hasManualTemp
    ? input.manualTempC!
    : FUZZY_CONFIG.defaultStorageTempC[input.storageType];
  const tempSource: 'manual' | 'default' = hasManualTemp ? 'manual' : 'default';

  const range = FUZZY_CONFIG.acceptableTempRangeC[input.storageType];
  let tempDeviationC = 0;
  if (usedTempC < range.min) {
    tempDeviationC = round2(range.min - usedTempC);
  } else if (usedTempC > range.max) {
    tempDeviationC = round2(usedTempC - range.max);
  }

  // Jika data lama simpan atau batas umur simpan tidak lengkap -> minta pengguna melengkapi
  if (
    input.storageDays === null ||
    input.maxShelfDays === null ||
    Number.isNaN(input.storageDays) ||
    Number.isNaN(input.maxShelfDays) ||
    input.maxShelfDays <= 0
  ) {
    return {
      decision: 'data_kurang',
      label: 'Lengkapi data penyimpanan',
      reason: 'Data tanggal beli atau referensi batas umur simpan belum tersedia untuk evaluasi penyimpanan.',
      usedTempC,
      tempSource,
      durationRatio: null,
      tempDeviationC,
      trace: null,
    };
  }

  const safeStorageDays = Math.max(0, input.storageDays);
  const durationRatio = round2(safeStorageDays / input.maxShelfDays);

  const ratioMu = fuzzify(durationRatio, FUZZY_CONFIG.storage.rasioDurasi);
  const tempMu = fuzzify(tempDeviationC, FUZZY_CONFIG.storage.penyimpanganSuhu);

  const activeRules: ActiveRuleTrace[] = [];
  const consequentStrengths: Partial<
    Record<'sesuai_panduan' | 'segera_konsumsi' | 'periksa_keamanan', number>
  > = {};

  for (const rule of STORAGE_RULES) {
    const muRatio = ratioMu[rule.if.rasioDurasi];
    const muTemp = tempMu[rule.if.penyimpanganSuhu];
    const alpha = round4(Math.min(muRatio, muTemp));

    if (alpha > 0) {
      activeRules.push({
        ruleId: rule.id,
        condition: `Rasio durasi ${rule.if.rasioDurasi} (${muRatio}) DAN Deviasi suhu ${rule.if.penyimpanganSuhu} (${muTemp})`,
        consequent: formatStorageLabel(rule.then),
        alpha,
        note: rule.note,
      });
      const prev = consequentStrengths[rule.then] ?? 0;
      if (alpha > prev) consequentStrengths[rule.then] = alpha;
    }
  }

  activeRules.sort((a, b) => b.alpha - a.alpha);

  const { value: score, samples } = defuzzifyCentroid(
    FUZZY_CONFIG.storage.keluaran,
    consequentStrengths,
    FUZZY_CONFIG.genericCentroidStep
  );

  let decision: StorageResult['decision'];
  if (score <= FUZZY_CONFIG.storage.thresholds.sesuaiPanduanMax) {
    decision = 'sesuai_panduan';
  } else if (score <= FUZZY_CONFIG.storage.thresholds.segeraKonsumsiMax) {
    decision = 'segera_konsumsi';
  } else {
    decision = 'periksa_keamanan';
  }

  // Pengaman suhu/durasi ekstrem
  let hardRuleNote: string | null = null;
  if (durationRatio > 1.0 && decision === 'sesuai_panduan') {
    decision = 'periksa_keamanan';
    hardRuleNote = 'Durasi simpan telah melewati batas referensi panduan.';
  } else if (tempDeviationC >= 5 && decision === 'sesuai_panduan') {
    decision = 'periksa_keamanan';
    hardRuleNote = `Suhu (${usedTempC}°C) menyimpang ${tempDeviationC}°C dari rentang panduan (${range.min}–${range.max}°C).`;
  }

  const label = formatStorageLabel(decision);
  const tempInfo = `${usedTempC}°C (${tempSource === 'manual' ? 'suhu manual' : 'asumsi default'}, rentang panduan ${range.min}–${range.max}°C)`;
  const reason =
    hardRuleNote ??
    (decision === 'sesuai_panduan'
      ? `Lama simpan ${safeStorageDays} dari ${input.maxShelfDays} hari (${Math.round(durationRatio * 100)}%) pada ${tempInfo}. Ini sesuai panduan, bukan jaminan pasti aman — tetap periksa kondisi produk.`
      : decision === 'segera_konsumsi'
        ? `Lama simpan sudah mencapai ${Math.round(durationRatio * 100)}% dari batas referensi pada ${tempInfo}. Sebaiknya segera digunakan atau dipertimbangkan diskon.`
        : `Periksa aroma, warna, dan tekstur sebelum digunakan. Lama simpan ${safeStorageDays}/${input.maxShelfDays} hari pada ${tempInfo}.`);

  const trace: FuzzyTrace = {
    method: 'Mamdani (MIN-MAX, Centroid)',
    inputs: {
      rasioDurasi: { value: durationRatio, unit: 'rasio', memberships: ratioMu },
      penyimpanganSuhu: { value: tempDeviationC, unit: '°C', memberships: tempMu },
    },
    activeRules,
    outputVariable: FUZZY_CONFIG.storage.keluaran.label,
    outputUnit: FUZZY_CONFIG.storage.keluaran.unit,
    aggregatedSamples: samples,
    defuzzifiedValue: score,
    hardRuleTriggered: hardRuleNote,
  };

  return {
    decision,
    label,
    reason,
    usedTempC,
    tempSource,
    durationRatio,
    tempDeviationC,
    trace,
  };
}

function formatStorageLabel(d: StorageResult['decision']): string {
  switch (d) {
    case 'sesuai_panduan':
      return 'Sesuai panduan';
    case 'segera_konsumsi':
      return 'Segera konsumsi';
    case 'periksa_keamanan':
      return 'Periksa keamanan produk';
    default:
      return 'Lengkapi data penyimpanan';
  }
}
