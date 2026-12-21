/**
 * Fungsi 2: Mesin Fuzzy Mamdani untuk Guna Ulang.
 *
 * ATURAN KEAMANAN TEGAS (hard rule) dievaluasi SEBELUM fuzzy
 * dan TIDAK BOLEH dilonggarkan oleh hasil fuzzy:
 * a. Kontaminasi "jelas", kondisi "busuk", atau daging/seafood lewat tanggal
 *    -> "Tidak digunakan kembali; dibuang sesuai prosedur" (merah).
 * b. Barang yang sudah LEWAT tanggal kedaluwarsa tidak pernah mendapat saran
 *    yang berujung dikonsumsi manusia; hanya kompos/non-konsumsi atau buang.
 * c. "Olah ulang" hanya untuk barang belum lewat tanggal, kondisi baik atau
 *    mulai menurun, dan tidak terkontaminasi.
 */

import { FUZZY_CONFIG } from './config';
import { defuzzifyCentroid, fuzzify, round4 } from './core';
import type { ActiveRuleTrace, FuzzyTrace, ReuseInput, ReuseResult } from './types';

export const SAFETY_LABELS = {
  hijau: 'Boleh diolah ulang (sesuai panduan)',
  kuning: 'Hanya non-konsumsi (kompos/tanaman)',
  merah: 'Jangan dikonsumsi/diolah ulang, buang sesuai prosedur',
} as const;

interface ReuseRule {
  id: string;
  if: {
    kondisi: 'baik' | 'menurun' | 'busuk';
    kontaminasi: 'tidak' | 'dicurigai' | 'jelas';
    nabati: 'non_nabati' | 'nabati';
  };
  then: 'tidak_digunakan' | 'kompos' | 'olah_ulang';
  note: string;
}

const REUSE_RULES: readonly ReuseRule[] = [
  // Kondisi baik & bersih
  { id: 'G01', if: { kondisi: 'baik', kontaminasi: 'tidak', nabati: 'non_nabati' }, then: 'olah_ulang', note: 'Masih layak diolah ulang sesuai panduan' },
  { id: 'G02', if: { kondisi: 'baik', kontaminasi: 'tidak', nabati: 'nabati' }, then: 'olah_ulang', note: 'Nabati segar layak diolah menjadi hidangan baru' },
  // Kondisi mulai menurun & bersih
  { id: 'G03', if: { kondisi: 'menurun', kontaminasi: 'tidak', nabati: 'non_nabati' }, then: 'olah_ulang', note: 'Dapat diolah ulang sebelum melewati tanggal' },
  { id: 'G04', if: { kondisi: 'menurun', kontaminasi: 'tidak', nabati: 'nabati' }, then: 'kompos', note: 'Sisa nabati yang menurun cocok untuk kompos/olahan cepat' },
  // Kontaminasi dicurigai -> arahkan ke non-konsumsi (nabati) atau buang
  { id: 'G05', if: { kondisi: 'baik', kontaminasi: 'dicurigai', nabati: 'nabati' }, then: 'kompos', note: 'Dicurigai kontaminasi: tidak untuk dikonsumsi' },
  { id: 'G06', if: { kondisi: 'menurun', kontaminasi: 'dicurigai', nabati: 'nabati' }, then: 'kompos', note: 'Dicurigai kontaminasi: hanya non-konsumsi' },
  { id: 'G07', if: { kondisi: 'baik', kontaminasi: 'dicurigai', nabati: 'non_nabati' }, then: 'tidak_digunakan', note: 'Non-nabati dicurigai kontaminasi sebaiknya dibuang' },
  { id: 'G08', if: { kondisi: 'menurun', kontaminasi: 'dicurigai', nabati: 'non_nabati' }, then: 'tidak_digunakan', note: 'Berisiko keamanan pangan' },
  // Kondisi busuk / kontaminasi jelas (pengaman tambahan selain hard rule)
  { id: 'G09', if: { kondisi: 'busuk', kontaminasi: 'tidak', nabati: 'nabati' }, then: 'tidak_digunakan', note: 'Busuk tidak digunakan kembali' },
  { id: 'G10', if: { kondisi: 'busuk', kontaminasi: 'tidak', nabati: 'non_nabati' }, then: 'tidak_digunakan', note: 'Busuk tidak digunakan kembali' },
  { id: 'G11', if: { kondisi: 'baik', kontaminasi: 'jelas', nabati: 'nabati' }, then: 'tidak_digunakan', note: 'Kontaminasi jelas wajib dibuang' },
  { id: 'G12', if: { kondisi: 'menurun', kontaminasi: 'jelas', nabati: 'nabati' }, then: 'tidak_digunakan', note: 'Kontaminasi jelas wajib dibuang' },
];

export function evaluateReuse(input: ReuseInput): ReuseResult {
  const isPlantBased =
    input.isPlantBased ?? FUZZY_CONFIG.plantBasedCategories.includes(input.category);

  // ==================== HARD RULE (a) ====================
  if (input.contamination === 'jelas') {
    return hardStopResult(
      'Tidak digunakan kembali; dibuang sesuai prosedur',
      'Hard rule (a): Kontaminasi jelas terdeteksi. Tidak boleh diolah ulang atau dikomposkan.'
    );
  }

  if (input.physicalCondition === 'busuk') {
    return hardStopResult(
      'Tidak digunakan kembali; dibuang sesuai prosedur',
      'Hard rule (a): Kondisi fisik busuk. Demi keamanan pangan, buang sesuai prosedur.'
    );
  }

  if (input.category === 'daging_seafood' && input.remainingDays < 0) {
    return hardStopResult(
      'Tidak digunakan kembali; dibuang sesuai prosedur',
      'Hard rule (a): Daging atau seafood yang sudah lewat tanggal tidak boleh digunakan kembali.'
    );
  }

  // ==================== PERSIAPAN FUZZY ====================
  const conditionScore = FUZZY_CONFIG.conditionToScore[input.physicalCondition];
  const contaminationScore = FUZZY_CONFIG.contaminationToScore[input.contamination];
  const plantScore = isPlantBased ? 85 : 15;

  const condMu = fuzzify(conditionScore, FUZZY_CONFIG.reuse.kondisi);
  const contMu = fuzzify(contaminationScore, FUZZY_CONFIG.reuse.kontaminasi);
  const plantMu = fuzzify(plantScore, FUZZY_CONFIG.reuse.kesesuaianNabati);

  // ==================== HARD RULE (b) ====================
  // Barang lewat tanggal TIDAK PERNAH mendapat saran dikonsumsi manusia.
  const isExpired = input.remainingDays < 0;
  const activeRules: ActiveRuleTrace[] = [];
  const consequentStrengths: Partial<Record<'tidak_digunakan' | 'kompos' | 'olah_ulang', number>> = {};

  for (const rule of REUSE_RULES) {
    // Jika lewat tanggal atau kontaminasi dicurigai, larang konsekuen 'olah_ulang'
    let effectiveConsequent = rule.then;
    if ((isExpired || input.contamination === 'dicurigai') && rule.then === 'olah_ulang') {
      effectiveConsequent = isPlantBased ? 'kompos' : 'tidak_digunakan';
    }

    const muCond = condMu[rule.if.kondisi];
    const muCont = contMu[rule.if.kontaminasi];
    const muPlant = plantMu[rule.if.nabati];
    const alpha = round4(Math.min(muCond, muCont, muPlant));

    if (alpha > 0) {
      activeRules.push({
        ruleId: rule.id,
        condition: `Kondisi ${rule.if.kondisi} (${muCond}) DAN Kontaminasi ${rule.if.kontaminasi} (${muCont}) DAN ${rule.if.nabati === 'nabati' ? 'Nabati' : 'Non-nabati'} (${muPlant})`,
        consequent:
          effectiveConsequent !== rule.then
            ? `${formatDecision(effectiveConsequent)} (dikunci aturan keamanan)`
            : formatDecision(effectiveConsequent),
        alpha,
        note: rule.note,
      });

      const prev = consequentStrengths[effectiveConsequent] ?? 0;
      if (alpha > prev) consequentStrengths[effectiveConsequent] = alpha;
    }
  }

  activeRules.sort((a, b) => b.alpha - a.alpha);

  const { value: score, samples } = defuzzifyCentroid(
    FUZZY_CONFIG.reuse.keluaran,
    consequentStrengths,
    FUZZY_CONFIG.genericCentroidStep
  );

  // Pemetaan skor fuzzy ke keputusan
  let decision: ReuseResult['decision'];
  if (score <= FUZZY_CONFIG.reuse.thresholds.tidakDigunakanMax) {
    decision = 'tidak_digunakan';
  } else if (score <= FUZZY_CONFIG.reuse.thresholds.komposMax) {
    decision = 'kompos';
  } else {
    decision = 'olah_ulang';
  }

  // Pengunci keamanan akhir (tidak boleh dilonggarkan)
  let hardRuleNote: string | null = null;
  if (isExpired && decision === 'olah_ulang') {
    decision = isPlantBased || input.category === 'susu_telur' ? 'kompos' : 'tidak_digunakan';
    hardRuleNote = 'Hard rule (b): Sudah lewat tanggal, saran dibatasi hanya non-konsumsi atau buang.';
  } else if (isExpired) {
    hardRuleNote = 'Hard rule (b): Sudah lewat tanggal, saran konsumsi manusia dinonaktifkan.';
  } else if (input.contamination === 'dicurigai' && decision === 'olah_ulang') {
    decision = isPlantBased ? 'kompos' : 'tidak_digunakan';
    hardRuleNote = 'Hard rule keamanan: Kontaminasi dicurigai, saran konsumsi manusia dinonaktifkan.';
  }

  // Khusus susu lewat tanggal (tanpa kontaminasi jelas / busuk): hanya non-konsumsi (siraman tanaman)
  if (isExpired && input.category === 'susu_telur' && decision === 'tidak_digunakan' && input.contamination !== 'dicurigai') {
    decision = 'kompos';
  }

  const trace: FuzzyTrace = {
    method: 'Mamdani (MIN-MAX, Centroid)',
    inputs: {
      kondisiFisik: { value: conditionScore, unit: 'skor', memberships: condMu },
      kontaminasi: { value: contaminationScore, unit: 'skor', memberships: contMu },
      kesesuaianNabati: { value: plantScore, unit: 'skor', memberships: plantMu },
    },
    activeRules,
    outputVariable: FUZZY_CONFIG.reuse.keluaran.label,
    outputUnit: FUZZY_CONFIG.reuse.keluaran.unit,
    aggregatedSamples: samples,
    defuzzifiedValue: score,
    hardRuleTriggered: hardRuleNote,
  };

  if (decision === 'tidak_digunakan') {
    return {
      decision,
      safetyLevel: 'merah',
      safetyLabel: SAFETY_LABELS.merah,
      headline: 'Tidak digunakan kembali; dibuang sesuai prosedur',
      reason:
        hardRuleNote ??
        'Berdasarkan kondisi dan tingkat risiko kontaminasi, barang ini tidak disarankan untuk dimanfaatkan ulang.',
      hardRuleApplied: Boolean(hardRuleNote),
      allowHumanConsumption: false,
      trace,
    };
  }

  if (decision === 'kompos') {
    return {
      decision,
      safetyLevel: 'kuning',
      safetyLabel: SAFETY_LABELS.kuning,
      headline:
        input.category === 'susu_telur'
          ? 'Hanya non-konsumsi (encerkan untuk siraman tanaman)'
          : 'Arahkan ke kompos atau non-konsumsi',
      reason: isExpired
        ? 'Barang sudah lewat tanggal sehingga tidak boleh dikonsumsi manusia. Manfaatkan hanya untuk keperluan non-konsumsi jika bersih dari jamur parah.'
        : input.contamination === 'dicurigai'
          ? 'Ada dugaan kontaminasi sehingga tidak aman dikonsumsi. Gunakan hanya untuk kompos jika sesuai.'
          : 'Lebih cocok dimanfaatkan menjadi kompos atau keperluan non-konsumsi lainnya.',
      hardRuleApplied: isExpired || input.contamination === 'dicurigai',
      allowHumanConsumption: false,
      trace,
    };
  }

  return {
    decision: 'olah_ulang',
    safetyLevel: 'hijau',
    safetyLabel: SAFETY_LABELS.hijau,
    headline: 'Boleh diolah ulang sebelum melewati tanggal',
    reason:
      'Barang belum melewati tanggal, kondisinya masih baik atau mulai menurun tanpa tanda kontaminasi. Pastikan memeriksa bau, warna, dan tekstur sebelum diolah.',
    hardRuleApplied: false,
    allowHumanConsumption: true,
    trace,
  };
}

function hardStopResult(headline: string, reason: string): ReuseResult {
  return {
    decision: 'tidak_digunakan',
    safetyLevel: 'merah',
    safetyLabel: SAFETY_LABELS.merah,
    headline,
    reason,
    hardRuleApplied: true,
    allowHumanConsumption: false,
    trace: {
      method: 'Mamdani (MIN-MAX, Centroid)',
      inputs: {},
      activeRules: [],
      outputVariable: FUZZY_CONFIG.reuse.keluaran.label,
      outputUnit: FUZZY_CONFIG.reuse.keluaran.unit,
      aggregatedSamples: [],
      defuzzifiedValue: 0,
      hardRuleTriggered: reason,
    },
  };
}

function formatDecision(d: 'tidak_digunakan' | 'kompos' | 'olah_ulang'): string {
  if (d === 'olah_ulang') return 'Olah ulang';
  if (d === 'kompos') return 'Kompos / non-konsumsi';
  return 'Tidak digunakan';
}
