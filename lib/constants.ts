import type {
  ContaminationLevel,
  FoodCategory,
  PhysicalCondition,
  StorageType,
} from './fuzzy';

export const CATEGORY_LABELS: Record<FoodCategory, string> = {
  sayur_buah: 'Sayur & Buah',
  daging_seafood: 'Daging & Seafood',
  susu_telur: 'Susu & Telur',
  roti_bakery: 'Roti & Bakery',
  minuman: 'Minuman',
  bahan_kering: 'Bahan Kering',
  olahan: 'Olahan',
  lainnya: 'Lainnya',
};

export const STORAGE_LABELS: Record<StorageType, string> = {
  kulkas: 'Kulkas',
  freezer: 'Freezer',
  suhu_ruang: 'Suhu Ruang',
  rak_kering: 'Rak Kering',
};

export const CONDITION_LABELS: Record<PhysicalCondition, string> = {
  baik: 'Baik',
  mulai_menurun: 'Mulai menurun',
  busuk: 'Busuk',
};

export const CONTAMINATION_LABELS: Record<ContaminationLevel, string> = {
  tidak: 'Tidak ada',
  dicurigai: 'Dicurigai',
  jelas: 'Jelas terkontaminasi',
};

export const ACTION_LABELS: Record<
  'dipakai' | 'diskon_diterapkan' | 'diolah' | 'dikomposkan' | 'dibuang',
  string
> = {
  dipakai: 'Dipakai',
  diskon_diterapkan: 'Diskon diterapkan',
  diolah: 'Diolah ulang',
  dikomposkan: 'Dikomposkan',
  dibuang: 'Dibuang',
};

export const SAVED_ACTION_TYPES = [
  'dipakai',
  'diskon_diterapkan',
  'diolah',
  'dikomposkan',
] as const;

export const FOOD_TYPE_OPTIONS = [
  { value: 'susu_segar', label: 'Susu segar', category: 'susu_telur' },
  { value: 'yoghurt', label: 'Yoghurt', category: 'susu_telur' },
  { value: 'telur', label: 'Telur', category: 'susu_telur' },
  { value: 'roti', label: 'Roti / Bakery', category: 'roti_bakery' },
  { value: 'sayuran_daun', label: 'Sayuran daun', category: 'sayur_buah' },
  { value: 'buah_segar', label: 'Buah segar', category: 'sayur_buah' },
  { value: 'daging_seafood', label: 'Daging & Seafood', category: 'daging_seafood' },
  { value: 'minuman', label: 'Minuman', category: 'minuman' },
  { value: 'kopi', label: 'Kopi', category: 'minuman' },
  { value: 'bahan_kering', label: 'Bahan kering', category: 'bahan_kering' },
  { value: 'olahan', label: 'Makanan olahan', category: 'olahan' },
] as const;

export const CATEGORY_TO_DEFAULT_FOOD_TYPE: Record<FoodCategory, string> = {
  sayur_buah: 'sayuran_daun',
  daging_seafood: 'daging_seafood',
  susu_telur: 'susu_segar',
  roti_bakery: 'roti',
  minuman: 'minuman',
  bahan_kering: 'bahan_kering',
  olahan: 'olahan',
  lainnya: 'bahan_kering',
};
