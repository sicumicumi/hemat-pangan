/**
 * KONFIGURASI TUNGGAL MESIN FUZZY MAMDANI - HEMAT PANGAN
 *
 * CATATAN PENELITIAN:
 * Semua parameter fungsi keanggotaan, batas suhu, dan tabel aturan di bawah ini adalah
 * NILAI AWAL (placeholder) yang perlu diverifikasi/disesuaikan dengan sumber jurnal,
 * literatur keamanan pangan (mis. BPOM/USDA), serta hasil kalibrasi lapangan.
 */

import type {
  ContaminationLevel,
  DemandLabel,
  DiscountLabel,
  DiscountRule,
  FoodCategory,
  FuzzyVariableConfig,
  PhysicalCondition,
  StockLabel,
  StockMode,
  StorageType,
  TimeLabel,
} from './types';

export const FUZZY_CONFIG = {
  /**
   * Saklar mode perhitungan variabel stok pada Fungsi 1 (Diskon):
   * - 'apa_adanya' (DEFAULT, sesuai rancangan jurnal): menggunakan jumlah stok satuan langsung (0-100).
   * - 'hari_stok_habis': mengubah stok menjadi rasio stok / rata-rata penjualan harian (hari).
   *   Keunggulan 'hari_stok_habis': lebih adil membandingkan barang laris (stok 40 habis 2 hari)
   *   dengan barang lambat (stok 40 habis 20 hari).
   */
  stockMode: 'apa_adanya' as StockMode,

  /** Batas minimum hasil diskon (%) agar disarankan kepada pemilik. Di bawah ini: "Belum perlu diskon". */
  minActionableDiscountPercent: 5,

  /** Langkah diskretisasi untuk defuzzifikasi centroid (semakin kecil semakin presisi). */
  discountCentroidStep: 0.5,
  genericCentroidStep: 1,

  /** Pemetaan kondisi fisik & kontaminasi ke nilai numerik (0-100) untuk Fungsi 2. */
  conditionToScore: {
    baik: 0,
    mulai_menurun: 50,
    busuk: 100,
  } satisfies Record<PhysicalCondition, number>,

  contaminationToScore: {
    tidak: 0,
    dicurigai: 50,
    jelas: 100,
  } satisfies Record<ContaminationLevel, number>,

  /** Kategori yang dianggap berbasis nabati (sesuai untuk kompos apabila bersih & lolos aturan). */
  plantBasedCategories: ['sayur_buah', 'roti_bakery', 'bahan_kering'] as readonly FoodCategory[],

  /** Suhu default berdasarkan tempat simpan (°C) — PERLU DIVERIFIKASI/DISESUAIKAN. */
  defaultStorageTempC: {
    kulkas: 4,
    freezer: -18,
    suhu_ruang: 28,
    rak_kering: 28,
  } satisfies Record<StorageType, number>,

  /** Rentang suhu yang sesuai panduan per tempat simpan (°C) — PERLU DIVERIFIKASI/DISESUAIKAN. */
  acceptableTempRangeC: {
    kulkas: { min: 0, max: 5, isFrozen: false },
    freezer: { min: -24, max: -15, isFrozen: true },
    suhu_ruang: { min: 15, max: 30, isFrozen: false },
    rak_kering: { min: 15, max: 30, isFrozen: false },
  } satisfies Record<StorageType, { min: number; max: number; isFrozen: boolean }>,

  // =========================================================================
  // FUNGSI 1: DISKON — Himpunan Fuzzy (PERLU DIVERIFIKASI/DISESUAIKAN)
  // =========================================================================
  discount: {
    sisaWaktu: {
      label: 'Sisa Waktu',
      unit: 'hari',
      universe: [0, 14] as const,
      sets: {
        singkat: { type: 'trapezoid', params: [0, 0, 2, 4] },
        sedang: { type: 'triangle', params: [2, 4.5, 7] },
        panjang: { type: 'trapezoid', params: [5, 7, 14, 14] },
      },
    } satisfies FuzzyVariableConfig<TimeLabel>,

    /** Dipakai ketika stockMode = 'apa_adanya' (DEFAULT sesuai jurnal). */
    stok: {
      label: 'Jumlah Stok',
      unit: 'satuan',
      universe: [0, 100] as const,
      sets: {
        sedikit: { type: 'trapezoid', params: [0, 0, 5, 15] },
        cukup: { type: 'triangle', params: [10, 25, 45] },
        banyak: { type: 'trapezoid', params: [35, 50, 100, 100] },
      },
    } satisfies FuzzyVariableConfig<StockLabel>,

    /** Dipakai ketika stockMode = 'hari_stok_habis' (= stok / penjualan harian). */
    stokHariHabis: {
      label: 'Hari Stok Habis',
      unit: 'hari',
      universe: [0, 30] as const,
      sets: {
        sedikit: { type: 'trapezoid', params: [0, 0, 1.5, 3.5] },
        cukup: { type: 'triangle', params: [2.5, 5.5, 9] },
        banyak: { type: 'trapezoid', params: [7, 12, 30, 30] },
      },
    } satisfies FuzzyVariableConfig<StockLabel>,

    permintaan: {
      label: 'Permintaan',
      unit: 'terjual/hari',
      universe: [0, 20] as const,
      sets: {
        rendah: { type: 'trapezoid', params: [0, 0, 2, 5] },
        sedang: { type: 'triangle', params: [3, 6, 10] },
        tinggi: { type: 'trapezoid', params: [8, 12, 20, 20] },
      },
    } satisfies FuzzyVariableConfig<DemandLabel>,

    keluaran: {
      label: 'Saran Diskon',
      unit: '%',
      universe: [0, 50] as const,
      sets: {
        rendah: { type: 'trapezoid', params: [0, 0, 5, 15] },
        sedang: { type: 'triangle', params: [10, 25, 40] },
        tinggi: { type: 'trapezoid', params: [35, 45, 50, 50] },
      },
    } satisfies FuzzyVariableConfig<DiscountLabel>,
  },

  /**
   * 27 Aturan IF-THEN Lengkap (3 x 3 x 3) untuk Fungsi 1 (Diskon).
   * Ditulis EKSPLISIT (tidak dihitung dinamis saat runtime).
   * Prinsip pembuatan:
   *   skor = urgensi waktu (singkat=2, sedang=1, panjang=0)
   *        + stok (banyak=2, cukup=1, sedikit=0)
   *        + permintaan (rendah=2, sedang=1, tinggi=0)
   *   skor 0-2 -> rendah, skor 3-4 -> sedang, skor 5-6 -> tinggi.
   *
   * PERLU DIVERIFIKASI/DISESUAIKAN dengan pakar/jurnal.
   */
  discountRules: [
    // --- Sisa waktu: SINGKAT (skor waktu = 2) ---
    { id: 'R01', if: { sisaWaktu: 'singkat', stok: 'banyak', permintaan: 'rendah' }, then: 'tinggi', score: 6, note: 'Contoh jurnal: urgensi tertinggi' },
    { id: 'R02', if: { sisaWaktu: 'singkat', stok: 'banyak', permintaan: 'sedang' }, then: 'tinggi', score: 5, note: 'Stok menumpuk & waktu sempit' },
    { id: 'R03', if: { sisaWaktu: 'singkat', stok: 'banyak', permintaan: 'tinggi' }, then: 'sedang', score: 4, note: 'Laris tetapi stok banyak & mendesak' },
    { id: 'R04', if: { sisaWaktu: 'singkat', stok: 'cukup', permintaan: 'rendah' }, then: 'tinggi', score: 5, note: 'Waktu sempit & penjualan lambat' },
    { id: 'R05', if: { sisaWaktu: 'singkat', stok: 'cukup', permintaan: 'sedang' }, then: 'sedang', score: 4, note: 'Perlu dorongan diskon sedang' },
    { id: 'R06', if: { sisaWaktu: 'singkat', stok: 'cukup', permintaan: 'tinggi' }, then: 'sedang', score: 3, note: 'Laris tetapi waktu hampir habis' },
    { id: 'R07', if: { sisaWaktu: 'singkat', stok: 'sedikit', permintaan: 'rendah' }, then: 'sedang', score: 4, note: 'Stok kecil tetapi sulit terjual' },
    { id: 'R08', if: { sisaWaktu: 'singkat', stok: 'sedikit', permintaan: 'sedang' }, then: 'sedang', score: 3, note: 'Habiskan sisa sebelum lewat tanggal' },
    { id: 'R09', if: { sisaWaktu: 'singkat', stok: 'sedikit', permintaan: 'tinggi' }, then: 'rendah', score: 2, note: 'Stok sedikit & cepat laku' },

    // --- Sisa waktu: SEDANG (skor waktu = 1) ---
    { id: 'R10', if: { sisaWaktu: 'sedang', stok: 'banyak', permintaan: 'rendah' }, then: 'tinggi', score: 5, note: 'Stok berlebih & jarang laku' },
    { id: 'R11', if: { sisaWaktu: 'sedang', stok: 'banyak', permintaan: 'sedang' }, then: 'sedang', score: 4, note: 'Mulai kurangi stok berlebih' },
    { id: 'R12', if: { sisaWaktu: 'sedang', stok: 'banyak', permintaan: 'tinggi' }, then: 'sedang', score: 3, note: 'Pantau perputaran stok' },
    { id: 'R13', if: { sisaWaktu: 'sedang', stok: 'cukup', permintaan: 'rendah' }, then: 'sedang', score: 4, note: 'Dorong penjualan yang melambat' },
    { id: 'R14', if: { sisaWaktu: 'sedang', stok: 'cukup', permintaan: 'sedang' }, then: 'sedang', score: 3, note: 'Contoh jurnal: kondisi menengah' },
    { id: 'R15', if: { sisaWaktu: 'sedang', stok: 'cukup', permintaan: 'tinggi' }, then: 'rendah', score: 2, note: 'Penjualan cukup baik' },
    { id: 'R16', if: { sisaWaktu: 'sedang', stok: 'sedikit', permintaan: 'rendah' }, then: 'sedang', score: 3, note: 'Permintaan rendah perlu pancingan ringan' },
    { id: 'R17', if: { sisaWaktu: 'sedang', stok: 'sedikit', permintaan: 'sedang' }, then: 'rendah', score: 2, note: 'Kemungkinan habis alami' },
    { id: 'R18', if: { sisaWaktu: 'sedang', stok: 'sedikit', permintaan: 'tinggi' }, then: 'rendah', score: 1, note: 'Aman tanpa diskon besar' },

    // --- Sisa waktu: PANJANG (skor waktu = 0) ---
    { id: 'R19', if: { sisaWaktu: 'panjang', stok: 'banyak', permintaan: 'rendah' }, then: 'sedang', score: 4, note: 'Overstock lambat meski umur masih panjang' },
    { id: 'R20', if: { sisaWaktu: 'panjang', stok: 'banyak', permintaan: 'sedang' }, then: 'sedang', score: 3, note: 'Waspadai kelebihan stok' },
    { id: 'R21', if: { sisaWaktu: 'panjang', stok: 'banyak', permintaan: 'tinggi' }, then: 'rendah', score: 2, note: 'Umur panjang & penjualan sehat' },
    { id: 'R22', if: { sisaWaktu: 'panjang', stok: 'cukup', permintaan: 'rendah' }, then: 'sedang', score: 3, note: 'Mulai promosikan perlahan' },
    { id: 'R23', if: { sisaWaktu: 'panjang', stok: 'cukup', permintaan: 'sedang' }, then: 'rendah', score: 2, note: 'Kondisi normal stabil' },
    { id: 'R24', if: { sisaWaktu: 'panjang', stok: 'cukup', permintaan: 'tinggi' }, then: 'rendah', score: 1, note: 'Tidak butuh diskon' },
    { id: 'R25', if: { sisaWaktu: 'panjang', stok: 'sedikit', permintaan: 'rendah' }, then: 'rendah', score: 2, note: 'Risiko kecil' },
    { id: 'R26', if: { sisaWaktu: 'panjang', stok: 'sedikit', permintaan: 'sedang' }, then: 'rendah', score: 1, note: 'Kondisi sangat aman' },
    { id: 'R27', if: { sisaWaktu: 'panjang', stok: 'sedikit', permintaan: 'tinggi' }, then: 'rendah', score: 0, note: 'Contoh jurnal: urgensi terendah' },
  ] as readonly DiscountRule[],

  // =========================================================================
  // FUNGSI 2: GUNA ULANG — Himpunan Fuzzy (PERLU DIVERIFIKASI/DISESUAIKAN)
  // =========================================================================
  reuse: {
    kondisi: {
      label: 'Kondisi Fisik',
      unit: 'skor',
      universe: [0, 100] as const,
      sets: {
        baik: { type: 'trapezoid', params: [0, 0, 20, 45] },
        menurun: { type: 'triangle', params: [25, 50, 75] },
        busuk: { type: 'trapezoid', params: [55, 80, 100, 100] },
      },
    } satisfies FuzzyVariableConfig<'baik' | 'menurun' | 'busuk'>,

    kontaminasi: {
      label: 'Kontaminasi',
      unit: 'skor',
      universe: [0, 100] as const,
      sets: {
        tidak: { type: 'trapezoid', params: [0, 0, 15, 40] },
        dicurigai: { type: 'triangle', params: [20, 50, 80] },
        jelas: { type: 'trapezoid', params: [60, 85, 100, 100] },
      },
    } satisfies FuzzyVariableConfig<'tidak' | 'dicurigai' | 'jelas'>,

    kesesuaianNabati: {
      label: 'Kesesuaian Kompos/Nabati',
      unit: 'skor',
      universe: [0, 100] as const,
      sets: {
        non_nabati: { type: 'trapezoid', params: [0, 0, 25, 55] },
        nabati: { type: 'trapezoid', params: [40, 70, 100, 100] },
      },
    } satisfies FuzzyVariableConfig<'non_nabati' | 'nabati'>,

    keluaran: {
      label: 'Skor Pemanfaatan',
      unit: 'skor',
      universe: [0, 100] as const,
      sets: {
        tidak_digunakan: { type: 'trapezoid', params: [0, 0, 20, 40] },
        kompos: { type: 'triangle', params: [30, 50, 70] },
        olah_ulang: { type: 'trapezoid', params: [60, 80, 100, 100] },
      },
    } satisfies FuzzyVariableConfig<'tidak_digunakan' | 'kompos' | 'olah_ulang'>,

    /** Batas pemetaan defuzzifikasi skor (0-100) ke kategori keputusan */
    thresholds: {
      tidakDigunakanMax: 38,
      komposMax: 68,
    },
  },

  // =========================================================================
  // FUNGSI 3: PENYIMPANAN — Himpunan Fuzzy (PERLU DIVERIFIKASI/DISESUAIKAN)
  // =========================================================================
  storage: {
    /** Rasio = lama simpan (hari) / batas umur simpan shelf_life (hari) */
    rasioDurasi: {
      label: 'Rasio Lama Simpan',
      unit: 'rasio',
      universe: [0, 2] as const,
      sets: {
        pendek: { type: 'trapezoid', params: [0, 0, 0.45, 0.7] },
        mendekati: { type: 'triangle', params: [0.55, 0.85, 1.1] },
        melebihi: { type: 'trapezoid', params: [0.95, 1.15, 2, 2] },
      },
    } satisfies FuzzyVariableConfig<'pendek' | 'mendekati' | 'melebihi'>,

    /** Penyimpangan suhu dari rentang panduan (°C) */
    penyimpanganSuhu: {
      label: 'Penyimpangan Suhu',
      unit: '°C',
      universe: [0, 25] as const,
      sets: {
        sesuai: { type: 'trapezoid', params: [0, 0, 1.5, 3.5] },
        sedang: { type: 'triangle', params: [2, 5.5, 9] },
        jauh: { type: 'trapezoid', params: [7, 12, 25, 25] },
      },
    } satisfies FuzzyVariableConfig<'sesuai' | 'sedang' | 'jauh'>,

    /** Keluaran skor risiko penyimpanan (0-100) */
    keluaran: {
      label: 'Risiko Penyimpanan',
      unit: 'skor',
      universe: [0, 100] as const,
      sets: {
        sesuai_panduan: { type: 'trapezoid', params: [0, 0, 20, 40] },
        segera_konsumsi: { type: 'triangle', params: [30, 52, 74] },
        periksa_keamanan: { type: 'trapezoid', params: [64, 84, 100, 100] },
      },
    } satisfies FuzzyVariableConfig<'sesuai_panduan' | 'segera_konsumsi' | 'periksa_keamanan'>,

    thresholds: {
      sesuaiPanduanMax: 36,
      segeraKonsumsiMax: 66,
    },
  },

  // =========================================================================
  // STATUS URGENSI INVENTARIS (berbasis fuzzy sisa waktu + hard rule < 0)
  // =========================================================================
  urgency: {
    keluaran: {
      label: 'Skor Urgensi',
      unit: 'skor',
      universe: [0, 100] as const,
      sets: {
        aman: { type: 'trapezoid', params: [0, 0, 20, 38] },
        segera: { type: 'triangle', params: [30, 50, 70] },
        kritis: { type: 'trapezoid', params: [62, 82, 100, 100] },
      },
    } satisfies FuzzyVariableConfig<'aman' | 'segera' | 'kritis'>,
    thresholds: {
      amanMax: 36,
      segeraMax: 64,
    },
  },
} as const;
