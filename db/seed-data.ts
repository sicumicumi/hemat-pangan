import { db } from './index';
import {
  DEMO_OWNER_ID,
  actions,
  emissionFactors,
  items,
  reuseIdeas,
  sales,
  settings,
  shelfLife,
} from './schema';

/** Helper membuat tanggal ISO (YYYY-MM-DD) relatif terhadap hari ini */
function daysFromToday(offsetDays: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function dateTimeFromToday(offsetDays: number, hour = 10): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(hour, 15, 0, 0);
  return d.toISOString();
}

const SHELF_LIFE_SEED = [
  // Susu
  { food_type: 'susu_segar', storage_type: 'kulkas' as const, shelf_days: 5, source: 'Contoh awal — perlu diverifikasi', verified: false },
  { food_type: 'susu_segar', storage_type: 'freezer' as const, shelf_days: 90, source: 'Contoh awal — perlu diverifikasi', verified: false },
  { food_type: 'susu_segar', storage_type: 'suhu_ruang' as const, shelf_days: 1, source: 'Contoh awal — perlu diverifikasi', verified: false },
  // Yoghurt
  { food_type: 'yoghurt', storage_type: 'kulkas' as const, shelf_days: 10, source: 'Contoh awal — perlu diverifikasi', verified: false },
  { food_type: 'yoghurt', storage_type: 'freezer' as const, shelf_days: 60, source: 'Contoh awal — perlu diverifikasi', verified: false },
  { food_type: 'yoghurt', storage_type: 'suhu_ruang' as const, shelf_days: 1, source: 'Contoh awal — perlu diverifikasi', verified: false },
  // Telur
  { food_type: 'telur', storage_type: 'kulkas' as const, shelf_days: 28, source: 'Contoh awal — perlu diverifikasi', verified: false },
  { food_type: 'telur', storage_type: 'suhu_ruang' as const, shelf_days: 14, source: 'Contoh awal — perlu diverifikasi', verified: false },
  // Roti
  { food_type: 'roti', storage_type: 'suhu_ruang' as const, shelf_days: 4, source: 'Contoh awal — perlu diverifikasi', verified: false },
  { food_type: 'roti', storage_type: 'kulkas' as const, shelf_days: 7, source: 'Contoh awal — perlu diverifikasi', verified: false },
  { food_type: 'roti', storage_type: 'freezer' as const, shelf_days: 90, source: 'Contoh awal — perlu diverifikasi', verified: false },
  // Sayuran daun
  { food_type: 'sayuran_daun', storage_type: 'kulkas' as const, shelf_days: 5, source: 'Contoh awal — perlu diverifikasi', verified: false },
  { food_type: 'sayuran_daun', storage_type: 'suhu_ruang' as const, shelf_days: 1, source: 'Contoh awal — perlu diverifikasi', verified: false },
  { food_type: 'sayuran_daun', storage_type: 'freezer' as const, shelf_days: 180, source: 'Contoh awal — perlu diverifikasi', verified: false },
  // Buah segar
  { food_type: 'buah_segar', storage_type: 'suhu_ruang' as const, shelf_days: 5, source: 'Contoh awal — perlu diverifikasi', verified: false },
  { food_type: 'buah_segar', storage_type: 'kulkas' as const, shelf_days: 7, source: 'Contoh awal — perlu diverifikasi', verified: false },
  { food_type: 'buah_segar', storage_type: 'freezer' as const, shelf_days: 120, source: 'Contoh awal — perlu diverifikasi', verified: false },
  // Daging/Seafood
  { food_type: 'daging_seafood', storage_type: 'kulkas' as const, shelf_days: 2, source: 'Contoh awal — perlu diverifikasi', verified: false },
  { food_type: 'daging_seafood', storage_type: 'freezer' as const, shelf_days: 120, source: 'Contoh awal — perlu diverifikasi', verified: false },
  { food_type: 'daging_seafood', storage_type: 'suhu_ruang' as const, shelf_days: 0, source: 'Contoh awal — perlu diverifikasi', verified: false },
  // Bahan kering
  { food_type: 'bahan_kering', storage_type: 'rak_kering' as const, shelf_days: 180, source: 'Contoh awal — perlu diverifikasi', verified: false },
  { food_type: 'bahan_kering', storage_type: 'suhu_ruang' as const, shelf_days: 120, source: 'Contoh awal — perlu diverifikasi', verified: false },
  // Minuman
  { food_type: 'minuman', storage_type: 'kulkas' as const, shelf_days: 14, source: 'Contoh awal — perlu diverifikasi', verified: false },
  { food_type: 'minuman', storage_type: 'rak_kering' as const, shelf_days: 90, source: 'Contoh awal — perlu diverifikasi', verified: false },
  // Olahan
  { food_type: 'olahan', storage_type: 'kulkas' as const, shelf_days: 4, source: 'Contoh awal — perlu diverifikasi', verified: false },
  { food_type: 'olahan', storage_type: 'freezer' as const, shelf_days: 45, source: 'Contoh awal — perlu diverifikasi', verified: false },
  { food_type: 'olahan', storage_type: 'suhu_ruang' as const, shelf_days: 1, source: 'Contoh awal — perlu diverifikasi', verified: false },
  // Kopi
  { food_type: 'kopi', storage_type: 'rak_kering' as const, shelf_days: 60, source: 'Contoh awal — perlu diverifikasi', verified: false },
  { food_type: 'kopi', storage_type: 'kulkas' as const, shelf_days: 30, source: 'Contoh awal — perlu diverifikasi', verified: false },
];

const REUSE_IDEAS_SEED = [
  {
    name: 'Kompos kulit & sisa sayur/buah',
    applicable_categories: JSON.stringify(['sayur_buah']),
    idea: 'Kompos alami untuk kebun atau pot tanaman',
    short_steps: 'Cacah sisa sayur/buah bebas minyak & jamur berbahaya, campur daun kering dengan rasio 1:2, aduk tiap 3 hari hingga menjadi kompos.',
    safety_level: 'kuning' as const,
    requires_not_expired: false,
    keyword_tags: 'sayur,bayam,wortel,buah,tomat,pisang,kulit',
  },
  {
    name: 'Kaldu sayur hangat',
    applicable_categories: JSON.stringify(['sayur_buah']),
    idea: 'Kaldu sayur rumahan yang kaya rasa',
    short_steps: 'Hanya jika belum lewat tanggal dan bebas jamur. Cuci bersih sisa sayur segar, rebus perlahan 45 menit bersama rempah, saring, lalu dinginkan.',
    safety_level: 'hijau' as const,
    requires_not_expired: true,
    keyword_tags: 'sayur,bayam,wortel,sisa',
  },
  {
    name: 'Remah roti atau puding roti',
    applicable_categories: JSON.stringify(['roti_bakery']),
    idea: 'Tepung roti renyah atau puding roti hangat',
    short_steps: 'Untuk roti keras yang belum berjamur dan belum lewat tanggal: panggang api kecil hingga kering lalu haluskan, atau rendam dengan susu & telur untuk puding.',
    safety_level: 'hijau' as const,
    requires_not_expired: true,
    keyword_tags: 'roti,tawar,sourdough,bakery,keras',
  },
  {
    name: 'Bolu pisang atau smoothie',
    applicable_categories: JSON.stringify(['sayur_buah']),
    idea: 'Bolu pisang lembut atau smoothie dingin',
    short_steps: 'Kupas pisang terlalu matang yang masih bersih & belum lewat tanggal. Bekukan untuk smoothie atau lumatkan menjadi adonan bolu pisang.',
    safety_level: 'hijau' as const,
    requires_not_expired: true,
    keyword_tags: 'pisang,buah',
  },
  {
    name: 'Pupuk & penyerap bau ampas kopi',
    applicable_categories: JSON.stringify(['minuman', 'bahan_kering']),
    idea: 'Pupuk tanaman atau penyerap bau kulkas',
    short_steps: 'Keringkan ampas kopi di wadah terbuka. Taburkan tipis di tanah pot tanaman atau taruh dalam mangkuk kecil di dalam kulkas untuk menyerap bau.',
    safety_level: 'kuning' as const,
    requires_not_expired: false,
    keyword_tags: 'kopi,ampas',
  },
  {
    name: 'Puding vanilla atau pancake susu',
    applicable_categories: JSON.stringify(['susu_telur']),
    idea: 'Puding vanilla lembut atau adonan pancake',
    short_steps: 'Khusus susu yang masih sebelum tanggal kedaluwarsa & tidak berbau asam. Panaskan perlahan bersama gula, maizena, dan vanilla hingga mengental.',
    safety_level: 'hijau' as const,
    requires_not_expired: true,
    keyword_tags: 'susu,segar,yoghurt',
  },
  {
    name: 'Air siraman tanaman dari susu lewat tanggal',
    applicable_categories: JSON.stringify(['susu_telur']),
    idea: 'Diencerkan untuk menyiram tanaman (non-konsumsi)',
    short_steps: 'JANGAN dikonsumsi atau dipanggang. Encerkan 1 bagian susu lewat tanggal dengan 4 bagian air bersih, lalu siram ke tanah pot (bukan daun) secukupnya.',
    safety_level: 'kuning' as const,
    requires_not_expired: false,
    keyword_tags: 'susu,uht,asam,menggumpal',
  },
  {
    name: 'Pembuangan aman daging/seafood',
    applicable_categories: JSON.stringify(['daging_seafood']),
    idea: 'Buang sesuai prosedur (jangan diolah ulang)',
    short_steps: 'Daging dan seafood yang sudah lewat tanggal atau berbau tidak sedap berisiko tinggi bakteri. Bungkus rapat dalam kantong tertutup dan buang ke tempat sampah.',
    safety_level: 'merah' as const,
    requires_not_expired: false,
    keyword_tags: 'daging,ayam,ikan,udang,seafood',
  },
  {
    name: 'Pembuangan makanan berjamur parah',
    applicable_categories: JSON.stringify([
      'sayur_buah',
      'daging_seafood',
      'susu_telur',
      'roti_bakery',
      'minuman',
      'bahan_kering',
      'olahan',
      'lainnya',
    ]),
    idea: 'Buang segera sesuai prosedur',
    short_steps: 'Jangan memotong bagian berjamur saja atau mencium spora terlalu dekat. Masukkan ke kantong tertutup dan buang agar tidak mengontaminasi stok lain.',
    safety_level: 'merah' as const,
    requires_not_expired: false,
    keyword_tags: 'jamur,busuk,kontaminasi',
  },
];

const EMISSION_FACTORS_SEED = [
  { category: 'sayur_buah', kg_co2e_per_kg: 1.5, source: 'Contoh awal estimasi — perlu sitasi', verified: false },
  { category: 'daging_seafood', kg_co2e_per_kg: 14.0, source: 'Contoh awal estimasi — perlu sitasi', verified: false },
  { category: 'susu_telur', kg_co2e_per_kg: 3.2, source: 'Contoh awal estimasi — perlu sitasi', verified: false },
  { category: 'roti_bakery', kg_co2e_per_kg: 1.4, source: 'Contoh awal estimasi — perlu sitasi', verified: false },
  { category: 'minuman', kg_co2e_per_kg: 1.2, source: 'Contoh awal estimasi — perlu sitasi', verified: false },
  { category: 'bahan_kering', kg_co2e_per_kg: 1.8, source: 'Contoh awal estimasi — perlu sitasi', verified: false },
  { category: 'olahan', kg_co2e_per_kg: 3.0, source: 'Contoh awal estimasi — perlu sitasi', verified: false },
  { category: 'lainnya', kg_co2e_per_kg: 2.0, source: 'Contoh awal estimasi — perlu sitasi', verified: false },
];

export async function resetAndSeedDemoData() {
  // Hapus data lama secara berurutan (anak -> induk)
  await db.delete(actions);
  await db.delete(sales);
  await db.delete(items);
  await db.delete(shelfLife);
  await db.delete(reuseIdeas);
  await db.delete(emissionFactors);
  await db.delete(settings);

  await db.insert(shelfLife).values(SHELF_LIFE_SEED);
  await db.insert(reuseIdeas).values(REUSE_IDEAS_SEED);
  await db.insert(emissionFactors).values(EMISSION_FACTORS_SEED);
  await db.insert(settings).values([
    { key: 'monthly_goal_kg', value: '15' },
    { key: 'monthly_zero_waste_days_goal', value: '20' },
    { key: 'owner_name', value: 'Pemilik Warung' },
  ]);

  // 14 barang demo realistis (kantin / warung / kafe kecil)
  const insertedItems = await db
    .insert(items)
    .values([
      {
        owner_id: DEMO_OWNER_ID,
        name: 'Susu segar',
        category: 'susu_telur',
        unit_price: 22000,
        stock: 16,
        unit: 'liter',
        unit_weight_kg: 1.0,
        storage_type: 'kulkas',
        purchased_at: daysFromToday(-4),
        expires_at: daysFromToday(1),
        physical_condition: 'baik',
        contamination: 'tidak',
        est_daily_sales: 3,
        status: 'aktif',
        food_type: 'susu_segar',
      },
      {
        owner_id: DEMO_OWNER_ID,
        name: 'Roti tawar putih',
        category: 'roti_bakery',
        unit_price: 18000,
        stock: 40,
        unit: 'bungkus',
        unit_weight_kg: 0.4,
        storage_type: 'suhu_ruang',
        purchased_at: daysFromToday(-2),
        expires_at: daysFromToday(2),
        physical_condition: 'baik',
        contamination: 'tidak',
        est_daily_sales: 5,
        status: 'aktif',
        food_type: 'roti',
      },
      {
        owner_id: DEMO_OWNER_ID,
        name: 'Bayam muda',
        category: 'sayur_buah',
        unit_price: 8000,
        stock: 12,
        unit: 'ikat',
        unit_weight_kg: 0.25,
        storage_type: 'kulkas',
        purchased_at: daysFromToday(-3),
        expires_at: daysFromToday(2),
        physical_condition: 'mulai_menurun',
        contamination: 'tidak',
        est_daily_sales: 2,
        status: 'aktif',
        food_type: 'sayuran_daun',
      },
      {
        owner_id: DEMO_OWNER_ID,
        name: 'Pisang raja matang',
        category: 'sayur_buah',
        unit_price: 15000,
        stock: 10,
        unit: 'sisir',
        unit_weight_kg: 0.6,
        storage_type: 'suhu_ruang',
        purchased_at: daysFromToday(-4),
        expires_at: daysFromToday(1),
        physical_condition: 'mulai_menurun',
        contamination: 'tidak',
        est_daily_sales: 2,
        status: 'aktif',
        food_type: 'buah_segar',
      },
      {
        owner_id: DEMO_OWNER_ID,
        name: 'Roti sourdough',
        category: 'roti_bakery',
        unit_price: 28000,
        stock: 4,
        unit: 'loaf',
        unit_weight_kg: 0.5,
        storage_type: 'suhu_ruang',
        purchased_at: daysFromToday(-5),
        expires_at: daysFromToday(-1),
        physical_condition: 'mulai_menurun',
        contamination: 'tidak',
        est_daily_sales: 1,
        status: 'aktif',
        food_type: 'roti',
      },
      {
        owner_id: DEMO_OWNER_ID,
        name: 'Susu UHT sisa',
        category: 'susu_telur',
        unit_price: 20000,
        stock: 2,
        unit: 'kotak',
        unit_weight_kg: 1.0,
        storage_type: 'kulkas',
        purchased_at: daysFromToday(-7),
        expires_at: daysFromToday(-2),
        physical_condition: 'mulai_menurun',
        contamination: 'tidak',
        est_daily_sales: 1,
        status: 'aktif',
        food_type: 'susu_segar',
      },
      {
        owner_id: DEMO_OWNER_ID,
        name: 'Dada ayam fillet',
        category: 'daging_seafood',
        unit_price: 38000,
        stock: 3,
        unit: 'pack',
        unit_weight_kg: 0.5,
        storage_type: 'kulkas',
        purchased_at: daysFromToday(-3),
        expires_at: daysFromToday(-1),
        physical_condition: 'mulai_menurun',
        contamination: 'dicurigai',
        est_daily_sales: 2,
        status: 'aktif',
        food_type: 'daging_seafood',
      },
      {
        owner_id: DEMO_OWNER_ID,
        name: 'Tomat ceri',
        category: 'sayur_buah',
        unit_price: 14000,
        stock: 5,
        unit: 'pack',
        unit_weight_kg: 0.3,
        storage_type: 'kulkas',
        purchased_at: daysFromToday(-4),
        expires_at: daysFromToday(2),
        physical_condition: 'busuk',
        contamination: 'jelas',
        est_daily_sales: 2,
        status: 'aktif',
        food_type: 'buah_segar',
      },
      {
        owner_id: DEMO_OWNER_ID,
        name: 'Yoghurt plain',
        category: 'susu_telur',
        unit_price: 24000,
        stock: 24,
        unit: 'cup',
        unit_weight_kg: 0.25,
        storage_type: 'kulkas',
        purchased_at: daysFromToday(-5),
        expires_at: daysFromToday(5),
        physical_condition: 'baik',
        contamination: 'tidak',
        est_daily_sales: 4,
        status: 'aktif',
        food_type: 'yoghurt',
      },
      {
        owner_id: DEMO_OWNER_ID,
        name: 'Beri beku',
        category: 'sayur_buah',
        unit_price: 42000,
        stock: 15,
        unit: 'pack',
        unit_weight_kg: 0.4,
        storage_type: 'freezer',
        purchased_at: daysFromToday(-28),
        expires_at: daysFromToday(28),
        physical_condition: 'baik',
        contamination: 'tidak',
        est_daily_sales: 2,
        status: 'aktif',
        food_type: 'buah_segar',
      },
      {
        owner_id: DEMO_OWNER_ID,
        name: 'Ikan dori beku',
        category: 'daging_seafood',
        unit_price: 45000,
        stock: 18,
        unit: 'pack',
        unit_weight_kg: 0.5,
        storage_type: 'freezer',
        purchased_at: daysFromToday(-20),
        expires_at: null, // dihitung otomatis dari shelf_life freezer (120 hari)
        physical_condition: 'baik',
        contamination: 'tidak',
        est_daily_sales: 3,
        status: 'aktif',
        food_type: 'daging_seafood',
      },
      {
        owner_id: DEMO_OWNER_ID,
        name: 'Telur ayam kampung',
        category: 'susu_telur',
        unit_price: 25000,
        stock: 8,
        unit: 'pack',
        unit_weight_kg: 0.5,
        storage_type: 'kulkas',
        purchased_at: daysFromToday(-6),
        expires_at: daysFromToday(12),
        physical_condition: 'baik',
        contamination: 'tidak',
        est_daily_sales: 4,
        manual_temp_c: 9, // sengaja agak hangat agar memicu info pemeriksaan suhu
        status: 'aktif',
        food_type: 'telur',
      },
      {
        owner_id: DEMO_OWNER_ID,
        name: 'Kopi bubuk house blend',
        category: 'minuman',
        unit_price: 55000,
        stock: 22,
        unit: 'bungkus',
        unit_weight_kg: 0.25,
        storage_type: 'rak_kering',
        purchased_at: daysFromToday(-15),
        expires_at: daysFromToday(45),
        physical_condition: 'baik',
        contamination: 'tidak',
        est_daily_sales: 3,
        status: 'aktif',
        food_type: 'kopi',
      },
      {
        owner_id: DEMO_OWNER_ID,
        name: 'Tepung terigu serbaguna',
        category: 'bahan_kering',
        unit_price: 13000,
        stock: 14,
        unit: 'kg',
        unit_weight_kg: 1.0,
        storage_type: 'rak_kering',
        purchased_at: daysFromToday(-10),
        expires_at: daysFromToday(60),
        physical_condition: 'baik',
        contamination: 'tidak',
        est_daily_sales: null, // sengaja kosong & tanpa riwayat sales
        status: 'aktif',
        food_type: 'bahan_kering',
      },
    ])
    .returning();

  const itemByName = new Map(insertedItems.map((it) => [it.name, it]));

  // Riwayat penjualan 14 hari terakhir (kecuali Tepung terigu serbaguna!)
  const dailyPatterns: Array<{ name: string; pattern: number[] }> = [
    { name: 'Susu segar', pattern: [3, 4, 2, 3, 2, 3, 4, 2, 3, 2, 1, 2, 2, 3] },
    { name: 'Roti tawar putih', pattern: [6, 5, 4, 5, 6, 4, 5, 5, 4, 6, 5, 4, 5, 6] },
    { name: 'Bayam muda', pattern: [2, 1, 2, 1, 2, 1, 2, 2, 1, 2, 1, 1, 2, 1] },
    { name: 'Pisang raja matang', pattern: [3, 2, 2, 1, 2, 3, 1, 2, 2, 1, 2, 1, 2, 1] },
    { name: 'Roti sourdough', pattern: [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1] },
    { name: 'Susu UHT sisa', pattern: [1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0] },
    { name: 'Dada ayam fillet', pattern: [2, 3, 2, 1, 2, 2, 1, 2, 1, 2, 1, 1, 0, 0] },
    { name: 'Tomat ceri', pattern: [2, 1, 2, 1, 1, 2, 1, 2, 1, 1, 1, 0, 1, 0] },
    { name: 'Yoghurt plain', pattern: [4, 5, 3, 4, 4, 5, 3, 4, 5, 4, 3, 4, 4, 5] },
    { name: 'Beri beku', pattern: [1, 2, 1, 2, 1, 1, 2, 2, 1, 2, 1, 1, 2, 1] },
    { name: 'Ikan dori beku', pattern: [3, 2, 3, 4, 2, 3, 3, 2, 3, 2, 4, 3, 2, 3] },
    { name: 'Telur ayam kampung', pattern: [5, 4, 4, 6, 4, 5, 5, 4, 5, 4, 6, 5, 4, 5] },
    { name: 'Kopi bubuk house blend', pattern: [3, 2, 4, 3, 2, 3, 4, 3, 2, 3, 3, 4, 2, 3] },
  ];

  const salesRows: Array<{ item_id: number; sold_at: string; quantity: number }> = [];
  for (const dp of dailyPatterns) {
    const it = itemByName.get(dp.name);
    if (!it) continue;
    dp.pattern.forEach((qty, idx) => {
      if (qty > 0) {
        salesRows.push({
          item_id: it.id,
          sold_at: dateTimeFromToday(-(13 - idx), 12 + (idx % 5)),
          quantity: qty,
        });
      }
    });
  }
  await db.insert(sales).values(salesRows);

  // Riwayat tindakan (actions) untuk angka dampak, lencana, runtun hari tanpa sisa, & grafik Wawasan
  const actionRows = [
    // Diselamatkan (dipakai, diskon_diterapkan, diolah, dikomposkan)
    { item_id: itemByName.get('Susu segar')!.id, type: 'diskon_diterapkan' as const, quantity: 3, discount_percent: 25, created_at: dateTimeFromToday(-2, 11) },
    { item_id: itemByName.get('Roti tawar putih')!.id, type: 'diskon_diterapkan' as const, quantity: 6, discount_percent: 30, created_at: dateTimeFromToday(-1, 15) },
    { item_id: itemByName.get('Bayam muda')!.id, type: 'diolah' as const, quantity: 4, discount_percent: null, created_at: dateTimeFromToday(-3, 9) },
    { item_id: itemByName.get('Pisang raja matang')!.id, type: 'diolah' as const, quantity: 3, discount_percent: null, created_at: dateTimeFromToday(-4, 16) },
    { item_id: itemByName.get('Yoghurt plain')!.id, type: 'dipakai' as const, quantity: 5, discount_percent: null, created_at: dateTimeFromToday(-5, 10) },
    { item_id: itemByName.get('Roti sourdough')!.id, type: 'dikomposkan' as const, quantity: 2, discount_percent: null, created_at: dateTimeFromToday(-1, 17) },
    { item_id: itemByName.get('Kopi bubuk house blend')!.id, type: 'dipakai' as const, quantity: 4, discount_percent: null, created_at: dateTimeFromToday(-6, 8) },
    { item_id: itemByName.get('Beri beku')!.id, type: 'dipakai' as const, quantity: 3, discount_percent: null, created_at: dateTimeFromToday(-10, 14) },
    { item_id: itemByName.get('Ikan dori beku')!.id, type: 'dipakai' as const, quantity: 3, discount_percent: null, created_at: dateTimeFromToday(-12, 13) },
    { item_id: itemByName.get('Telur ayam kampung')!.id, type: 'diskon_diterapkan' as const, quantity: 4, discount_percent: 15, created_at: dateTimeFromToday(-14, 10) },
    // Dibuang (tidak dihitung diselamatkan; hari terakhir dibuang = 7 hari lalu -> runtun 6 hari tanpa sisa!)
    { item_id: itemByName.get('Bayam muda')!.id, type: 'dibuang' as const, quantity: 2, discount_percent: null, created_at: dateTimeFromToday(-7, 18) },
    { item_id: itemByName.get('Susu UHT sisa')!.id, type: 'dibuang' as const, quantity: 1, discount_percent: null, created_at: dateTimeFromToday(-11, 17) },
    { item_id: itemByName.get('Roti sourdough')!.id, type: 'dibuang' as const, quantity: 1, discount_percent: null, created_at: dateTimeFromToday(-15, 19) },
    { item_id: itemByName.get('Tomat ceri')!.id, type: 'dibuang' as const, quantity: 2, discount_percent: null, created_at: dateTimeFromToday(-21, 18) },
    { item_id: itemByName.get('Dada ayam fillet')!.id, type: 'dibuang' as const, quantity: 1, discount_percent: null, created_at: dateTimeFromToday(-26, 19) },
    { item_id: itemByName.get('Bayam muda')!.id, type: 'dibuang' as const, quantity: 3, discount_percent: null, created_at: dateTimeFromToday(-34, 17) },
  ];

  await db.insert(actions).values(actionRows);

  return {
    itemsCount: insertedItems.length,
    salesCount: salesRows.length,
    actionsCount: actionRows.length,
  };
}
