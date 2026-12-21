/**
 * Tipe data murni untuk mesin logika Fuzzy Mamdani "Hemat Pangan".
 * Tidak memiliki ketergantungan pada UI maupun database.
 */

export type FoodCategory =
  | 'sayur_buah'
  | 'daging_seafood'
  | 'susu_telur'
  | 'roti_bakery'
  | 'minuman'
  | 'bahan_kering'
  | 'olahan'
  | 'lainnya';

export type StorageType = 'kulkas' | 'freezer' | 'suhu_ruang' | 'rak_kering';
export type PhysicalCondition = 'baik' | 'mulai_menurun' | 'busuk';
export type ContaminationLevel = 'tidak' | 'dicurigai' | 'jelas';
export type StockMode = 'apa_adanya' | 'hari_stok_habis';
export type UrgencyStatus = 'aman' | 'segera' | 'kritis' | 'kedaluwarsa';

export interface TrapezoidMF {
  type: 'trapezoid';
  /** [a, b, c, d]: naik a->b, datar b->c, turun c->d */
  params: readonly [number, number, number, number];
}

export interface TriangleMF {
  type: 'triangle';
  /** [a, b, c]: naik a->b, turun b->c */
  params: readonly [number, number, number];
}

export type MembershipFunction = TrapezoidMF | TriangleMF;

export interface FuzzyVariableConfig<TLabel extends string = string> {
  label: string;
  unit: string;
  universe: readonly [number, number];
  sets: Record<TLabel, MembershipFunction>;
}

export type TimeLabel = 'singkat' | 'sedang' | 'panjang';
export type StockLabel = 'sedikit' | 'cukup' | 'banyak';
export type DemandLabel = 'rendah' | 'sedang' | 'tinggi';
export type DiscountLabel = 'rendah' | 'sedang' | 'tinggi';

export interface DiscountRule {
  id: string;
  if: {
    sisaWaktu: TimeLabel;
    stok: StockLabel;
    permintaan: DemandLabel;
  };
  then: DiscountLabel;
  score: number;
  note: string;
}

export interface ActiveRuleTrace {
  ruleId: string;
  condition: string;
  consequent: string;
  /** Kekuatan tembak aturan (hasil operator MIN / alpha-cut) */
  alpha: number;
  note?: string;
}

export interface AggregatedPoint {
  x: number;
  mu: number;
}

export interface FuzzyTrace {
  method: 'Mamdani (MIN-MAX, Centroid)';
  inputs: Record<string, { value: number; unit: string; memberships: Record<string, number> }>;
  activeRules: ActiveRuleTrace[];
  outputVariable: string;
  outputUnit: string;
  /** Sampel kurva agregasi untuk inspeksi/visualisasi di panel transparansi */
  aggregatedSamples: AggregatedPoint[];
  defuzzifiedValue: number;
  hardRuleTriggered: string | null;
}

export interface DiscountInput {
  remainingDays: number;
  stock: number;
  /** Rata-rata terjual per hari (bisa null jika belum ada riwayat & estimasi) */
  dailySales: number | null;
  status?: 'aktif' | 'habis' | 'selesai';
  contamination?: ContaminationLevel;
  physicalCondition?: PhysicalCondition;
  /** Opsi override mode stok (default mengikuti config.stockMode) */
  stockMode?: StockMode;
}

export interface DiscountResult {
  eligible: boolean;
  /** Nilai diskon mentah hasil defuzzifikasi centroid */
  rawPercent: number;
  /** Nilai diskon yang disarankan untuk ditampilkan (dibulatkan ke kelipatan 5%) */
  recommendedPercent: number;
  category: DiscountLabel | 'tidak_berlaku';
  headline: string;
  reason: string;
  needsData: boolean;
  stockModeUsed: StockMode;
  effectiveStockValue: number;
  trace: FuzzyTrace | null;
}

export type ReuseDecision = 'olah_ulang' | 'kompos' | 'tidak_digunakan';
export type SafetyLevel = 'hijau' | 'kuning' | 'merah';

export interface ReuseInput {
  category: FoodCategory;
  remainingDays: number;
  physicalCondition: PhysicalCondition;
  contamination: ContaminationLevel;
  /** Opsional: jika tidak diisi, diturunkan dari kategori */
  isPlantBased?: boolean;
}

export interface ReuseResult {
  decision: ReuseDecision;
  safetyLevel: SafetyLevel;
  safetyLabel: string;
  headline: string;
  reason: string;
  hardRuleApplied: boolean;
  allowHumanConsumption: boolean;
  trace: FuzzyTrace | null;
}

export type StorageDecision =
  | 'sesuai_panduan'
  | 'segera_konsumsi'
  | 'periksa_keamanan'
  | 'data_kurang';

export interface StorageInput {
  storageType: StorageType;
  /** Suhu manual jika pengguna memasukkan pengukuran termometer (°C) */
  manualTempC?: number | null;
  /** Lama penyimpanan saat ini (hari) */
  storageDays: number | null;
  /** Batas umur simpan dari tabel shelf_life (hari) */
  maxShelfDays: number | null;
}

export interface StorageResult {
  decision: StorageDecision;
  label: string;
  reason: string;
  usedTempC: number;
  tempSource: 'manual' | 'default';
  durationRatio: number | null;
  tempDeviationC: number;
  trace: FuzzyTrace | null;
}

export interface UrgencyResult {
  status: UrgencyStatus;
  label: string;
  score: number;
  remainingDays: number;
  hardRuleApplied: boolean;
  memberships: Record<TimeLabel, number>;
}
