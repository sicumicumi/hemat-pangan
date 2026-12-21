/**
 * Skenario Black Box Testing untuk halaman /uji.
 * Mencakup 3 contoh aturan dari jurnal dan seluruh hard rule keamanan.
 */

import {
  calculateDiscount,
  evaluateReuse,
  evaluateStorage,
  type ContaminationLevel,
  type FoodCategory,
  type PhysicalCondition,
  type StorageType,
} from './fuzzy';

export interface DiscountTestScenario {
  id: string;
  label: string;
  source: string;
  input: {
    remainingDays: number;
    stock: number;
    dailySales: number | null;
    contamination?: ContaminationLevel;
    physicalCondition?: PhysicalCondition;
  };
  expected: string;
  check: (res: ReturnType<typeof calculateDiscount>) => boolean;
}

export interface ReuseTestScenario {
  id: string;
  label: string;
  source: string;
  input: {
    category: FoodCategory;
    remainingDays: number;
    physicalCondition: PhysicalCondition;
    contamination: ContaminationLevel;
  };
  expected: string;
  check: (res: ReturnType<typeof evaluateReuse>) => boolean;
}

export interface StorageTestScenario {
  id: string;
  label: string;
  source: string;
  input: {
    storageType: StorageType;
    manualTempC?: number | null;
    storageDays: number | null;
    maxShelfDays: number | null;
  };
  expected: string;
  check: (res: ReturnType<typeof evaluateStorage>) => boolean;
}

export const DISCOUNT_SCENARIOS: DiscountTestScenario[] = [
  {
    id: 'D1',
    label: 'Jurnal 1: Sisa singkat, stok banyak, permintaan rendah',
    source: 'Contoh Jurnal (R01)',
    input: { remainingDays: 1, stock: 70, dailySales: 1 },
    expected: 'Diskon tinggi (> 35%)',
    check: (r) => r.eligible && r.category === 'tinggi' && r.rawPercent > 35,
  },
  {
    id: 'D2',
    label: 'Jurnal 2: Sisa sedang, stok cukup, permintaan sedang',
    source: 'Contoh Jurnal (R14)',
    input: { remainingDays: 4.5, stock: 25, dailySales: 6 },
    expected: 'Diskon sedang (20–30%)',
    check: (r) => r.eligible && r.category === 'sedang' && r.rawPercent >= 20 && r.rawPercent <= 30,
  },
  {
    id: 'D3',
    label: 'Jurnal 3: Sisa panjang, stok sedikit, permintaan tinggi',
    source: 'Contoh Jurnal (R27)',
    input: { remainingDays: 10, stock: 3, dailySales: 15 },
    expected: 'Diskon rendah (< 12%)',
    check: (r) => r.eligible && r.category === 'rendah' && r.rawPercent < 12,
  },
  {
    id: 'D4',
    label: 'Barang sudah kedaluwarsa (sisa -1 hari)',
    source: 'Hard rule keamanan',
    input: { remainingDays: -1, stock: 20, dailySales: 2 },
    expected: 'Tidak disarankan didiskon',
    check: (r) => !r.eligible && Boolean(r.trace?.hardRuleTriggered),
  },
  {
    id: 'D5',
    label: 'Barang terkontaminasi jelas',
    source: 'Hard rule keamanan',
    input: { remainingDays: 2, stock: 20, dailySales: 2, contamination: 'jelas' },
    expected: 'Tidak disarankan didiskon',
    check: (r) => !r.eligible,
  },
  {
    id: 'D6',
    label: 'Riwayat & estimasi penjualan kosong',
    source: 'Validasi data',
    input: { remainingDays: 2, stock: 20, dailySales: null },
    expected: 'Minta lengkapi data (needsData=true)',
    check: (r) => !r.eligible && r.needsData,
  },
];

export const REUSE_SCENARIOS: ReuseTestScenario[] = [
  {
    id: 'G1',
    label: 'Kontaminasi jelas (sayur masih 3 hari)',
    source: 'Hard rule (a)',
    input: { category: 'sayur_buah', remainingDays: 3, physicalCondition: 'baik', contamination: 'jelas' },
    expected: 'Merah — Tidak digunakan kembali / buang',
    check: (r) => r.safetyLevel === 'merah' && !r.allowHumanConsumption && r.hardRuleApplied,
  },
  {
    id: 'G2',
    label: 'Kondisi fisik busuk (roti masih 2 hari)',
    source: 'Hard rule (a)',
    input: { category: 'roti_bakery', remainingDays: 2, physicalCondition: 'busuk', contamination: 'tidak' },
    expected: 'Merah — Tidak digunakan kembali / buang',
    check: (r) => r.safetyLevel === 'merah' && !r.allowHumanConsumption && r.hardRuleApplied,
  },
  {
    id: 'G3',
    label: 'Daging/seafood lewat tanggal',
    source: 'Hard rule (a)',
    input: { category: 'daging_seafood', remainingDays: -1, physicalCondition: 'mulai_menurun', contamination: 'tidak' },
    expected: 'Merah — Buang sesuai prosedur',
    check: (r) => r.safetyLevel === 'merah' && !r.allowHumanConsumption,
  },
  {
    id: 'G4',
    label: 'Susu lewat tanggal (tidak boleh disarankan dikonsumsi!)',
    source: 'Hard rule (b)',
    input: { category: 'susu_telur', remainingDays: -1, physicalCondition: 'mulai_menurun', contamination: 'tidak' },
    expected: 'Kuning — Hanya non-konsumsi (air tanaman)',
    check: (r) => r.safetyLevel === 'kuning' && !r.allowHumanConsumption && r.decision === 'kompos',
  },
  {
    id: 'G5',
    label: 'Roti belum lewat tanggal & bersih',
    source: 'Fuzzy (Olah ulang)',
    input: { category: 'roti_bakery', remainingDays: 1, physicalCondition: 'baik', contamination: 'tidak' },
    expected: 'Hijau — Boleh diolah ulang (sesuai panduan)',
    check: (r) => r.safetyLevel === 'hijau' && r.allowHumanConsumption,
  },
  {
    id: 'G6',
    label: 'Sisa sayur lewat tanggal & bersih',
    source: 'Hard rule (b) + Fuzzy',
    input: { category: 'sayur_buah', remainingDays: -2, physicalCondition: 'mulai_menurun', contamination: 'tidak' },
    expected: 'Kuning — Kompos / non-konsumsi',
    check: (r) => r.safetyLevel === 'kuning' && !r.allowHumanConsumption && r.decision === 'kompos',
  },
];

export const STORAGE_SCENARIOS: StorageTestScenario[] = [
  {
    id: 'S1',
    label: 'Kulkas ideal (4°C) & baru disimpan (1/7 hari)',
    source: 'Fuzzy',
    input: { storageType: 'kulkas', storageDays: 1, maxShelfDays: 7 },
    expected: 'Sesuai panduan',
    check: (r) => r.decision === 'sesuai_panduan',
  },
  {
    id: 'S2',
    label: 'Kulkas hangat (manual 14°C)',
    source: 'Fuzzy + Penyimpangan suhu',
    input: { storageType: 'kulkas', manualTempC: 14, storageDays: 2, maxShelfDays: 7 },
    expected: 'Periksa keamanan produk',
    check: (r) => r.decision === 'periksa_keamanan',
  },
  {
    id: 'S3',
    label: 'Durasi simpan melebihi batas panduan (6/4 hari)',
    source: 'Fuzzy + Rasio durasi',
    input: { storageType: 'suhu_ruang', storageDays: 6, maxShelfDays: 4 },
    expected: 'Periksa keamanan produk',
    check: (r) => r.decision === 'periksa_keamanan',
  },
  {
    id: 'S4',
    label: 'Batas umur simpan kosong',
    source: 'Validasi data',
    input: { storageType: 'kulkas', storageDays: 2, maxShelfDays: null },
    expected: 'Lengkapi data penyimpanan',
    check: (r) => r.decision === 'data_kurang',
  },
];
