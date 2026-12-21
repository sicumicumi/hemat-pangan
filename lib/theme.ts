/**
 * Token tema terpusat untuk aplikasi "Hemat Pangan".
 * Ubah warna di file ini agar seluruh tampilan (Tailwind & komponen UI) ikut berubah.
 * Palet dirancang sebagai sinyal urgensi seperti lampu lalu lintas, bukan sekadar hiasan.
 */
export const THEME_COLORS = {
  // Warna utama merek & status Aman
  primary: '#2E7D32',
  primaryHover: '#256628',
  primaryLight: '#E8F5E9',
  primarySoft: '#DCEFE0',

  // Latar lembut (lebih ramah di mata daripada putih polos)
  background: '#FAF7F0',
  surface: '#FFFFFF',
  surfaceMuted: '#F3EFE4',
  border: '#E6E1D3',

  // Teks
  textPrimary: '#1E2920',
  textSecondary: '#546256',
  textMuted: '#7B877D',

  // Status urgensi (WAJIB dipasangkan dengan ikon + teks demi aksesibilitas buta warna)
  safe: '#2E7D32',
  safeBg: '#E8F5E9',
  safeBorder: '#B9DFBC',

  warning: '#F9A825',
  warningText: '#8A5A00',
  warningBg: '#FFF8E1',
  warningBorder: '#FFE082',

  critical: '#E65100',
  criticalBg: '#FFF3E0',
  criticalBorder: '#FFCC80',

  expired: '#C62828',
  expiredBg: '#FFEBEE',
  expiredBorder: '#EF9A9A',

  // Fitur Guna Ulang (dipisah dari warna urgensi)
  reuse: '#00838F',
  reuseHover: '#006972',
  reuseBg: '#E0F2F1',
  reuseSoft: '#E3F2F4',
  reuseBorder: '#B2DFDB',
} as const;

export const BADGE_THRESHOLDS = [
  { id: 'pemula', label: 'Pejuang Awal', minKg: 1, description: 'Menyelamatkan 1 kg makanan' },
  { id: 'penyelamat', label: 'Penyelamat Pangan', minKg: 5, description: 'Menyelamatkan 5 kg makanan' },
  { id: 'pahlawan', label: 'Pahlawan Dapur', minKg: 10, description: 'Menyelamatkan 10 kg makanan' },
  { id: 'master', label: 'Duta Anti Limbah', minKg: 25, description: 'Menyelamatkan 25 kg makanan' },
] as const;
