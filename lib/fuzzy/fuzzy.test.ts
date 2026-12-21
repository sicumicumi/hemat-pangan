import { describe, expect, it } from 'vitest';
import {
  FUZZY_CONFIG,
  calculateDiscount,
  calculateDiscountTodayAndTomorrow,
  evaluateMF,
  evaluateReuse,
  evaluateStorage,
  evaluateUrgency,
} from './index';

describe('Fungsi Keanggotaan & Konfigurasi', () => {
  it('memiliki tepat 27 aturan eksplisit pada Fungsi 1 (Diskon)', () => {
    expect(FUZZY_CONFIG.discountRules).toHaveLength(27);
  });

  it('menghitung trapesium dan segitiga dengan benar', () => {
    expect(evaluateMF(0, { type: 'trapezoid', params: [0, 0, 2, 4] })).toBe(1);
    expect(evaluateMF(2, { type: 'trapezoid', params: [0, 0, 2, 4] })).toBe(1);
    expect(evaluateMF(3, { type: 'trapezoid', params: [0, 0, 2, 4] })).toBeCloseTo(0.5);
    expect(evaluateMF(4, { type: 'trapezoid', params: [0, 0, 2, 4] })).toBe(0);

    expect(evaluateMF(2, { type: 'triangle', params: [2, 4.5, 7] })).toBe(0);
    expect(evaluateMF(4.5, { type: 'triangle', params: [2, 4.5, 7] })).toBe(1);
    expect(evaluateMF(5.75, { type: 'triangle', params: [2, 4.5, 7] })).toBeCloseTo(0.5);
  });
});

describe('Fungsi 1: Fuzzy Mamdani Diskon', () => {
  it('kasus jurnal 1: (singkat, banyak, rendah) -> diskon tinggi', () => {
    const res = calculateDiscount({ remainingDays: 1, stock: 70, dailySales: 1 });
    expect(res.eligible).toBe(true);
    expect(res.category).toBe('tinggi');
    expect(res.rawPercent).toBeGreaterThan(35);
    expect(res.trace?.activeRules[0]?.ruleId).toBe('R01');
  });

  it('kasus jurnal 2: (sedang, cukup, sedang) -> diskon sedang', () => {
    const res = calculateDiscount({ remainingDays: 4.5, stock: 25, dailySales: 6 });
    expect(res.eligible).toBe(true);
    expect(res.category).toBe('sedang');
    expect(res.rawPercent).toBeGreaterThanOrEqual(20);
    expect(res.rawPercent).toBeLessThanOrEqual(30);
    expect(res.trace?.activeRules[0]?.ruleId).toBe('R14');
  });

  it('kasus jurnal 3: (panjang, sedikit, tinggi) -> diskon rendah', () => {
    const res = calculateDiscount({ remainingDays: 10, stock: 3, dailySales: 15 });
    expect(res.eligible).toBe(true);
    expect(res.category).toBe('rendah');
    expect(res.rawPercent).toBeLessThan(12);
    expect(res.trace?.activeRules[0]?.ruleId).toBe('R27');
  });

  it('membandingkan hari ini dan besok dengan menjalankan fuzzy yang sama (sisa - 1)', () => {
    const { today, tomorrow } = calculateDiscountTodayAndTomorrow({
      remainingDays: 3,
      stock: 40,
      dailySales: 5,
    });
    expect(today.eligible).toBe(true);
    expect(tomorrow.eligible).toBe(true);
    expect(tomorrow.rawPercent).toBeGreaterThanOrEqual(today.rawPercent);
  });

  it('mendukung saklar mode stok "hari_stok_habis"', () => {
    const res = calculateDiscount({
      remainingDays: 2,
      stock: 40,
      dailySales: 20, // habis 2 hari
      stockMode: 'hari_stok_habis',
    });
    expect(res.stockModeUsed).toBe('hari_stok_habis');
    expect(res.effectiveStockValue).toBeCloseTo(2);
    expect(res.eligible).toBe(true);
  });

  it('menolak barang kedaluwarsa atau terkontaminasi', () => {
    const expired = calculateDiscount({ remainingDays: -1, stock: 20, dailySales: 2 });
    expect(expired.eligible).toBe(false);
    expect(expired.trace?.hardRuleTriggered).toBeTruthy();

    const contam = calculateDiscount({
      remainingDays: 2,
      stock: 20,
      dailySales: 2,
      contamination: 'jelas',
    });
    expect(contam.eligible).toBe(false);
  });

  it('meminta pengguna melengkapi data jika riwayat/estimasi penjualan kosong', () => {
    const res = calculateDiscount({ remainingDays: 2, stock: 20, dailySales: null });
    expect(res.eligible).toBe(false);
    expect(res.needsData).toBe(true);
  });
});

describe('Fungsi 2: Guna Ulang & Hard Rule Keamanan', () => {
  it('hard rule (a): kontaminasi jelas -> buang (merah)', () => {
    const res = evaluateReuse({
      category: 'sayur_buah',
      remainingDays: 3,
      physicalCondition: 'baik',
      contamination: 'jelas',
    });
    expect(res.decision).toBe('tidak_digunakan');
    expect(res.safetyLevel).toBe('merah');
    expect(res.allowHumanConsumption).toBe(false);
    expect(res.hardRuleApplied).toBe(true);
  });

  it('hard rule (a): kondisi busuk -> buang (merah)', () => {
    const res = evaluateReuse({
      category: 'roti_bakery',
      remainingDays: 2,
      physicalCondition: 'busuk',
      contamination: 'tidak',
    });
    expect(res.decision).toBe('tidak_digunakan');
    expect(res.safetyLevel).toBe('merah');
    expect(res.allowHumanConsumption).toBe(false);
  });

  it('hard rule (a): daging/seafood lewat tanggal -> buang (merah)', () => {
    const res = evaluateReuse({
      category: 'daging_seafood',
      remainingDays: -1,
      physicalCondition: 'mulai_menurun',
      contamination: 'tidak',
    });
    expect(res.decision).toBe('tidak_digunakan');
    expect(res.safetyLevel).toBe('merah');
    expect(res.allowHumanConsumption).toBe(false);
  });

  it('hard rule (b): susu lewat tanggal TIDAK BOLEH disarankan dikonsumsi', () => {
    const res = evaluateReuse({
      category: 'susu_telur',
      remainingDays: -1,
      physicalCondition: 'mulai_menurun',
      contamination: 'tidak',
    });
    expect(res.allowHumanConsumption).toBe(false);
    expect(res.decision).not.toBe('olah_ulang');
    expect(res.safetyLevel).toBe('kuning');
  });

  it('roti keras belum lewat tanggal & bersih -> boleh olah ulang (hijau)', () => {
    const res = evaluateReuse({
      category: 'roti_bakery',
      remainingDays: 1,
      physicalCondition: 'baik',
      contamination: 'tidak',
    });
    expect(res.decision).toBe('olah_ulang');
    expect(res.safetyLevel).toBe('hijau');
    expect(res.allowHumanConsumption).toBe(true);
  });

  it('sisa sayur lewat tanggal & bersih -> kompos (kuning, non-konsumsi)', () => {
    const res = evaluateReuse({
      category: 'sayur_buah',
      remainingDays: -2,
      physicalCondition: 'mulai_menurun',
      contamination: 'tidak',
    });
    expect(res.decision).toBe('kompos');
    expect(res.safetyLevel).toBe('kuning');
    expect(res.allowHumanConsumption).toBe(false);
  });
});

describe('Fungsi 3: Evaluasi Penyimpanan', () => {
  it('suhu kulkas ideal & baru disimpan -> sesuai panduan', () => {
    const res = evaluateStorage({
      storageType: 'kulkas',
      storageDays: 1,
      maxShelfDays: 7,
    });
    expect(res.decision).toBe('sesuai_panduan');
    expect(res.label).toBe('Sesuai panduan');
    expect(res.usedTempC).toBe(4);
  });

  it('suhu kulkas menyimpang tinggi -> periksa keamanan produk', () => {
    const res = evaluateStorage({
      storageType: 'kulkas',
      manualTempC: 14,
      storageDays: 2,
      maxShelfDays: 7,
    });
    expect(res.decision).toBe('periksa_keamanan');
    expect(res.tempSource).toBe('manual');
    expect(res.tempDeviationC).toBe(9);
  });

  it('durasi melebihi batas panduan -> periksa keamanan produk', () => {
    const res = evaluateStorage({
      storageType: 'suhu_ruang',
      storageDays: 6,
      maxShelfDays: 4,
    });
    expect(res.decision).toBe('periksa_keamanan');
  });

  it('data tidak lengkap -> data_kurang', () => {
    const res = evaluateStorage({
      storageType: 'kulkas',
      storageDays: 2,
      maxShelfDays: null,
    });
    expect(res.decision).toBe('data_kurang');
  });
});

describe('Status Urgensi Inventaris', () => {
  it('mengklasifikasikan kedaluwarsa, kritis, segera, dan aman', () => {
    expect(evaluateUrgency(-1).status).toBe('kedaluwarsa');
    expect(evaluateUrgency(1).status).toBe('kritis');
    expect(evaluateUrgency(4.5).status).toBe('segera');
    expect(evaluateUrgency(10).status).toBe('aman');
  });
});
