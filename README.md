# Hemat Pangan

Prototipe web **Hemat Pangan**: buku catatan stok dan penjualan untuk pemilik usaha kecil (warung, kantin, kafe) dengan saran **diskon**, **guna ulang**, dan **info penyimpanan** menggunakan logika **Fuzzy Mamdani** murni (bukan `if-else` biasa).

> **Bukan marketplace:** tidak ada pembeli, keranjang, pembayaran, atau katalog publik. Diskon hanya berupa saran untuk pemilik usaha dengan tombol **Terapkan** / **Abaikan**. Keputusan akhir selalu berada di tangan pengguna.

## Fitur Utama

- **Beranda (`/`)**: ringkasan barang yang perlu perhatian hari ini, angka dampak (*kg diselamatkan*, *uang dihemat*, *CO₂ dikurangi* berlabel estimasi), lencana **Penyelamat Pangan**, runtun *hari tanpa sisa*, daftar prioritas, dan kartu **Hemat Cerdas**.
- **Inventaris (`/inventaris`)**: filter tempat simpan (*Kulkas / Freezer / Suhu Ruang / Rak Kering*), status, kategori, pencarian, bar sisa umur + ikon & teks status, tambah barang manual, tombol cepat **+1 terjual** + input jumlah, serta tombol nonaktif *Pindai barcode* & *Foto struk* (**Segera hadir**).
- **Detail Barang (`/inventaris/[id]`)**: perbandingan umur simpan dari tabel `shelf_life`, evaluasi penyimpanan (Fungsi 3), saran diskon (Fungsi 1), evaluasi guna ulang (Fungsi 2), riwayat penjualan & tindakan, tombol cepat (*Dipakai, Diskon, Guna Ulang, Buang*), edit & hapus.
- **Diskon (`/diskon`)**: saran diskon **Hari ini vs Besok** (nilai *besok* dihitung ulang dengan fuzzy pada sisa waktu dikurangi 1 hari), alasan lengkap, tombol **Terapkan / Abaikan**, dan panel **Lihat perhitungan fuzzy**.
- **Guna Ulang (`/guna-ulang`)**: evaluasi aturan keamanan tegas (*hard rule*) + Fuzzy Mamdani, label keamanan warna + ikon + teks (*hijau / kuning / merah*), disclaimer wajib, dan katalog ide guna ulang awal.
- **Wawasan (`/wawasan`)**: tren sisa mingguan, kategori paling banyak terbuang, dan target bulanan (`monthly_goal_kg`) yang bisa diubah.
- **Pengujian (`/uji`)**: tabel skenario *Black Box Testing* (3 contoh aturan jurnal + kasus *hard rule*), simulator interaktif Fuzzy Diskon, serta status verifikasi tabel `shelf_life` dan `emission_factors`.

## Mesin Fuzzy Mamdani (`lib/fuzzy/`)

Modul TypeScript murni tanpa ketergantungan UI maupun database:
- `lib/fuzzy/config.ts`: **satu file konfigurasi** untuk semua fungsi keanggotaan, **27 aturan eksplisit (3×3×3)**, ambang batas, suhu default, dan saklar mode stok.
- `lib/fuzzy/core.ts`: fuzzifikasi (trapesium/segitiga), inferensi MIN, agregasi MAX, dan defuzzifikasi **centroid** diskret.
- `lib/fuzzy/discount.ts`: Fungsi 1 (Diskon) + perhitungan *hari ini* & *besok*.
- `lib/fuzzy/reuse.ts`: Fungsi 2 (Guna Ulang) dengan evaluasi *hard rule* keamanan sebelum fuzzy.
- `lib/fuzzy/storage.ts`: Fungsi 3 (Info Penyimpanan) berbasis rasio durasi & penyimpangan suhu.
- `lib/fuzzy/urgency.ts`: penentuan status Inventaris (*Aman / Segera / Kritis / Kedaluwarsa*).

### Saklar Mode Stok (`FUZZY_CONFIG.stockMode`)

Di `lib/fuzzy/config.ts`:
- **`apa_adanya` (DEFAULT, sesuai rancangan jurnal)**: memakai jumlah stok satuan langsung (semesta 0–100).
- **`hari_stok_habis`**: mengubah stok menjadi rasio `stok / penjualan harian` (semesta 0–30 hari) agar perbandingan stok lebih adil antara barang yang cepat laku dan lambat laku.

---

## Menjalankan di Lokal

1. **Install dependensi**
   \`\`\`bash
   npm install
   \`\`\`

2. **Siapkan environment variable**
   Salin `.env.example` menjadi `.env.local` (opsional untuk lokal karena default sudah `file:./local.db`):
   \`\`\`env
   DATABASE_URL="file:./local.db"
   TURSO_AUTH_TOKEN=""
   \`\`\`

3. **Migrasi & Seed database**
   \`\`\`bash
   npm run db:setup
   \`\`\`
   (Atau terpisah: `npm run db:migrate` lalu `npm run db:seed`.)

4. **Jalankan unit test Fuzzy Mamdani**
   \`\`\`bash
   npm test
   \`\`\`

5. **Jalankan server development**
   \`\`\`bash
   npm run dev
   \`\`\`
   Buka `http://localhost:3000`.

## Asumsi & Catatan Penelitian

- Semua nilai fungsi keanggotaan, batas suhu, tabel `shelf_life`, `reuse_ideas`, dan `emission_factors` adalah **nilai awal (placeholder)** berlabel `verified = false` / `perlu diverifikasi`.
- Aplikasi memakai satu pemilik tetap (`owner_id = "demo-owner"`) tanpa login agar mudah diperluas ke autentikasi di tahap berikutnya.
- Perhitungan **uang dihemat** untuk tindakan `diskon_diterapkan` menghitung nilai pendapatan yang berhasil dipertahankan (`unit_price × jumlah × (1 - diskon/100)`), sedangkan tindakan `dipakai`, `diolah`, dan `dikomposkan` dihitung senilai `unit_price × jumlah`.
- Hasil fuzzy **tidak disimpan** di database, selalu dihitung ulang tiap halaman dibuka.