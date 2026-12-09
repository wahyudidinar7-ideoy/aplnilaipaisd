# E-RAPORT PAI & BP SD — Kurikulum Merdeka

Aplikasi web pengolahan nilai hingga cetak raport **Pendidikan Agama Islam & Budi Pekerti (PAI & BP)** jenjang **Sekolah Dasar (Kelas 1–6)** berbasis **Kurikulum Merdeka**. Seluruh proses hitung nilai, pembuatan deskripsi otomatis, penyimpanan data (`LocalStorage`), ekspor CSV, dan cetak PDF berjalan 100% di browser tanpa backend maupun API key.

## Fitur Utama

1. **Pengaturan Sekolah & Kelas**: Identitas sekolah (NPSN, alamat, kepala sekolah, guru PAI, wali kelas + NIP), tahun ajaran, semester (Ganjil/Genap), kota/tanggal raport, serta pilihan Kelas 1–6 (Rombel A/B/C).
2. **Data Siswa**: Tambah/edit/hapus siswa, pencarian nama, import dari Excel CSV (`NISN,Nama,Jenis Kelamin`), tombol muat 5 siswa contoh, dan reset data.
3. **Input Nilai PAI & BP (4 Elemen)**:
   - Al-Qur'an Hadis
   - Aqidah Akhlak
   - Fikih
   - Sejarah Kebudayaan Islam / SKI (otomatis aktif untuk Kelas 3–6, tersembunyi untuk Kelas 1–2)
   - Komponen per elemen: Sumatif 1, Sumatif 2, STS, SAS, dan Tugas/Proyek/Praktik dengan validasi 0–100 dan rata-rata otomatis (nilai kosong tidak dihitung 0).
4. **Deskripsi Capaian Otomatis**: Pembuatan deskripsi capaian tertinggi & yang perlu ditingkatkan berdasarkan nilai akhir Kurikulum Merdeka, lengkap dengan tombol *"Buat Deskripsi Otomatis Semua Siswa"* dan penyuntingan manual.
5. **Sikap, Kehadiran, Ekstrakurikuler & Catatan**: Penilaian 5 aspek sikap spiritual & sosial, absensi (Sakit/Izin/Tanpa Keterangan), daftar ekstrakurikuler, dan catatan wali kelas / guru PAI.
6. **Cetak Raport Resmi & Export PDF**: Tampilan raport siap cetak A4 dengan tombol navigasi Sebelumnya/Berikutnya, Cetak Semua Raport, dan Download PDF (`window.print()`).
7. **Dashboard, Rekap Nilai & Backup JSON**: Statistik ketuntasan (`KKTP >= 75`), grafik batang nilai kelas, rekap predikat A/B/C/D, ekspor CSV/PDF, serta Backup & Restore JSON.

---

## Cara Deploy ke Vercel (Gratis & Tanpa Konfigurasi Rumit)

Aplikasi ini dibuat dengan **React + Vite + Tailwind CSS** murni di sisi client (static SPA), sehingga sangat ringan dan langsung kompatibel dengan Vercel:

1. **Push kode ke GitHub / GitLab / Bitbucket**
   - Buat repository baru, lalu push seluruh file proyek ini ke repository tersebut.
2. **Import di Vercel**
   - Login ke [vercel.com](https://vercel.com), klik **Add New Project**, lalu pilih repository Anda.
3. **Pengaturan Build Vercel (Otomatis Terdeteksi)**
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Environment Variables**: Tidak diperlukan (kosongkan).
4. **Klik Deploy**
   - Tunggu ~30 detik hingga proses build selesai, aplikasi langsung siap digunakan oleh guru.

### Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Untuk menguji build produksi secara lokal:

```bash
npm run build
npm run preview
```
