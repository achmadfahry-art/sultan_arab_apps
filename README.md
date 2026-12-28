# 👑 SULTAN ARAB APP

<div align="center">
  <img src="apps/web/assets/logo_sultan_arab.jpg" alt="Logo Sultan Arab" width="120" style="border-radius: 50%; border: 3px solid #EFB52B; box-shadow: 0 4px 14px rgba(0,0,0,0.15);" />
  
  <h3>Sistem Absensi Multi-Cabang & Payroll Mandiri</h3>
  <p><strong>Aplikasi Full-Web Responsif (Ponsel & PC) dengan PostgreSQL Mandiri, Geofencing GPS Haversine, Kamera Presensi, dan Distribusi Slip Gaji PDF Resmi.</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Node.js-v20+-339933?logo=node.js&logoColor=white" alt="Node.js" />
    <img src="https://img.shields.io/badge/PostgreSQL-v18+-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL" />
    <img src="https://img.shields.io/badge/Architecture-Full--Web%20SPA-C90000" alt="Architecture" />
    <img src="https://img.shields.io/badge/Tests-16%2F16%20Passing-brightgreen" alt="Tests" />
    <img src="https://img.shields.io/badge/Status-Production%20Ready-EFB52B" alt="Status" />
  </p>
</div>

---

## 📌 Sekilas Proyek

**SULTAN ARAB APP** adalah aplikasi manajemen operasional absensi dan payroll karyawan multi-cabang yang dibangun khusus untuk operasional **Sultan Arab**. Aplikasi ini menggabungkan fleksibilitas penggunaan pada peramban ponsel (*mobile browser*) staf toko dan tampilan desktop luas untuk pengelola (*Manager & Owner*).

Sistem ini dirancang tanpa ketergantungan pihak ketiga yang mengikat (database mandiri PostgreSQL), siap berjalan di lingkungan server lokal, dan dapat dipindahkan (*lift-and-shift*) ke VPS Linux publik.

## 🌟 Fitur Utama (Versi 1.6.7)

### 🏢 1. Multi-Cabang & Validasi Lokasi Geofencing
- Mendukung cabang aktif:
  - **Kantor Pusat** (`HQ-BKS`): Titik koordinat resmi Bekasi dengan radius 150 meter.
  - **Cabang Cikarang** (`CBG-CKR`): Titik koordinat resmi Cikarang dengan radius 150 meter.
- **Tombol `+ Cabang` Dinamis**: Pengelola (Owner/Manager) dapat menambahkan cabang baru langsung lewat dashboard pengelola lengkap dengan input koordinat / Google Maps, dan shift crew toko otomatis terbit.
- Perhitungan jarak akurat menggunakan formula **Haversine** di sisi server untuk memvalidasi presensi staf.

### ⏰ 2. Shift Mandiri & Toleransi Keterlambatan
- Staf kantor dan admin bekerja dengan jam kerja reguler (**08:00 – 17:00 WIB**).
- Crew toko memilih shift kerja secara mandiri saat absen masuk:
  - **Shift Pagi**: 08:00 – 17:00 WIB
  - **Shift Siang**: 12:00 – 21:00 WIB
- Toleransi keterlambatan **15 menit** otomatis diperhitungkan sistem.
- **Wajib hanya absen masuk**, absen pulang bersifat fleksibel/opsional.

### 📸 3. Kamera Multi-Mode & Optimasi Otomatis
- **Live Stream Viewfinder**: Pratinjau langsung kamera dengan fitur balik kamera depan (*selfie*) dan belakang (*toko*) pada koneksi aman HTTPS.
- **Pemicu Kamera Bawaan HP**: Dukungan pemicu kamera bawaan Android & iOS (`capture="user"` / `capture="environment"`) yang 100% berfungsi lancar di peramban HP bahkan lewat jaringan HTTP IP tanpa terblokir izin browser.
- **Auto-Kompresi**: Foto beresolusi tinggi otomatis dioptimalkan ke resolusi optimal (maks. 1280x960 piksel, ~150KB) sebelum diunggah sehingga proses absen instan dan hemat kuota.

### 🍱 4. Uang Makan & Kunjungan Luar
- **Uang makan Rp10.000** hanya diberikan jika staf hadir secara fisik di area toko/kantor.
- Disediakan tombol **"Kunjungan Luar"** bagi staf yang bertugas di luar toko: absen berhasil tercatat tanpa batasan radius, namun **tidak mendapatkan uang makan**.

### 📄 5. Pusat Unggah Slip Gaji PDF Pengelola
- Disediakan khusus di **Dashboard Pengelola (`#management`) ➔ Tab "Slip Gaji PDF & Payroll"** untuk **Manager (Fauzi)** dan **Owner**.
- Manager/Owner dapat mengunggah berkas PDF untuk masing-masing nama staf, mengganti berkas, dan langsung mengirimkan notifikasi via WhatsApp.

### 📥 6. Unduhan Slip Gaji Staf Bersih (Tanpa Rincian Rumit)
- Layar **Slip Gaji (`#payslips`)** untuk karyawan/staf didesain sangat bersih: hanya menampilkan periode gaji, tanggal terbit, dan tombol utama **`📥 Unduh Slip Gaji (PDF)`**.
- Tidak ada kalkulasi matematis membingungkan bagi staf—dokumen resmi PDF dari pengelola menjadi satu-satunya acuan.

### 📲 7. Integrasi Notifikasi WhatsApp
- Tautan pesan instan WhatsApp (`api.whatsapp.com/send?phone=...`) otomatis tersedia setelah berkas slip PDF staf diunggah oleh pengelola.

### 🛡️ 8. Anti Duplikasi & Retensi Foto 7 Hari
- Proteksi idempotency token mencegah pencatatan presensi ganda akibat penekanan tombol berulang.
- Skrip retensi otomatis `scripts/cleanup-old-photos.js` membersihkan berkas foto lawas yang melewati 7 hari untuk menghemat ruang penyimpanan.

### 🌐 9. Akses Jaringan & Domain Produksi
- **Domain Resmi Publik (HTTPS Aktif)**: **[https://absen.sultanarab.store](https://absen.sultanarab.store)**
  - Di-host di **`vps-sultanarab`** (`VM-0-3-ubuntu`, `/home/ubuntu/sultan_arab_apps`, PM2 `sultan-app`) melalui **Cloudflare Tunnel** (`cloudflared.service`).
- **Akses Jaringan Privat (Tailscale)**:
  - `http://100.121.167.83:3000` (`vps-sultanarab`)
- **Dokumentasi Lengkap Setup Produksi & SOP Update**:
  - Lihat [docs/production_cloudflare_deployment.md](docs/production_cloudflare_deployment.md) untuk panduan deploy, migrasi DB, dan backup di `vps-sultanarab`.

### 📊 10. Rekapitulasi Bulanan Cut-Off `27–26`, Analisa & Download PDF (`v1.2.0+`)
- Periode cut-off rekap bulanan otomatis dihitung dari **tanggal 27 bulan sebelumnya s.d. tanggal 26 bulan berjalan** (contoh: November = `27 Okt – 26 Nov`).
- Dilengkapi **Analisa Rekap Bulanan** (tingkat ketepatan waktu tim, distribusi shift, sorotan karyawan, dan catatan per staf), rincian tanggal per karyawan, serta tombol **`Download PDF`** (`/api/v1/attendance/monthly-recap/pdf`).

---

## 👥 Roster & Akun Pengguna Resmi

Semua akun terdaftar menggunakan kata sandi bawaan (default: `password123`, Fauzi: `fauzi123`, Owner: `owner123`): 

| Nama | Role / Jabatan | Username | Penugasan Cabang | Hari Libur Tetap |
|---|---|---|---|---|
| **Fauzi** | **Manager & Staff** | `fauzi` | Kantor Pusat | Ahad |
| **Fahry** | Staff Kantor | `fahry` | Kantor Pusat | Ahad |
| **Miftah** | Staff Kantor | `miftah` | Kantor Pusat | Ahad |
| **Eka** | Admin CS | `eka` | Kantor Pusat | Selasa |
| **Mufti** | Crew Toko | `mufti` | Kantor Pusat | Kamis |
| **Kamal** | Crew Toko | `kamal` | Kantor Pusat | Rabu |
| **Arida** | Host Live | `arida` | Kantor Pusat | Jumat |
| **Zakie** | Crew Produksi | `zakie` | Kantor Pusat | Selasa |
| **Fina (Shafina)** | Crew Toko | `fina` | Kantor Pusat | Senin |
| **Milkan** | Kepala Toko Cikarang | `milkan` | Cabang Cikarang | Kamis |
| **Refan** | Crew Toko | `refan` | Cabang Cikarang | Selasa |
| **Owner** | **Owner Sultan Arab** | `owner` | Seluruh Cabang | - |

### 🔑 Pengelolaan Profil, Foto & Keamanan Akun
1. **Edit Profil Mandiri (Foto & Kata Sandi)**:
   - Menu `👤 Edit Profil` tersedia langsung di **Navigasi Bawah Mobile**, **Header Atas**, **Sidebar Desktop**, dan **Beranda (Quick Card)**.
   - Pengguna dapat mengunggah/mengganti foto profil (dari kamera ponsel maupun galeri) dengan kompresi otomatis, melihat identitas akun & cabang penempatan, serta mengganti kata sandi akun secara mandiri dalam satu tampilan terpadu yang responsif.
2. **Reset Password oleh Pengelola (Preventif Lupa Password)**:
   - Terletak di **Dashboard Pengelola** → Tab **👥 Karyawan & Cabang**.
   - Pada baris tiap karyawan terdapat tombol `🔑 Reset Password`.
   - Jika ada karyawan yang lupa kata sandi, Manager atau Owner dapat meresetnya ke password baru (atau default `sultan123`). Sesi aktif lama karyawan akan langsung dicabut secara otomatis demi keamanan.
   - Proteksi wewenang: Manager tidak dapat mereset akun Owner maupun sesama Manager.

---

## 🏗️ Struktur Direktori Proyek

```text
sultan_arab_apps/
├── apps/
│   ├── server/           # Backend Express, REST API v1, Middleware Auth & CORS
│   │   └── src/          # Routes (auth, attendance, branches, employees, payroll, schedules)
│   └── web/              # Frontend Full Web SPA (HTML5, Vanilla JS, CSS Design System)
│       └── assets/       # Aset grafis & Logo Sultan Arab
├── database/
│   ├── migrations/       # Skema DDL & Seed (001_initial_schema, 002_seed, 003_roster)
│   └── tests/            # Script verifikasi 24 tabel database
├── deploy/               # Konfigurasi reverse proxy Nginx untuk VPS Linux
├── docs/                 # Dokumentasi proyek (setup.md, decisions.md, progress.md, release.md)
├── scripts/              # Script otomatisasi database, retensi foto, dan role switcher
├── storage/              # Direktori privat (attendance-photos, payslips PDF)
└── tests/                # Test suite otomatis komprehensif (run_all_tests.js, verify_api.js)
```

---

## 🚀 Panduan Memulai Cepat (Quick Start)

### 1. Prasyarat
- **Node.js**: Versi 20 ke atas.
- **PostgreSQL**: Versi 16 ke atas (port lokal: `5433` atau `5432`).

### 2. Kloning Repositori
```bash
git clone https://github.com/achmadfahry-art/sultan_arab_apps.git
cd sultan_arab_apps
```

### 3. Pasang Dependensi
```bash
npm install
```

### 4. Konfigurasi Lingkungan (`.env`)
Salin file `.env.example` menjadi `.env`:
```bash
cp .env.example .env
```
Sesuaikan `DATABASE_URL` dengan kredensial PostgreSQL Anda:
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5433/sultan_arab_app
PORT=3000
SESSION_SECRET=sultan_arab_secret_key_development_2026
```

### 5. Jalankan Migrasi Database
```bash
node scripts/migrate.js
```

### 6. Jalankan Server
```bash
npm start
# atau
node apps/server/src/index.js
```
Aplikasi dapat dibuka di browser:
👉 **`http://localhost:3000`**

---

## 🧪 Pengujian Otomatis (Automated Testing)

Proyek ini dilengkapi test suite terpadu yang memverifikasi 24 tabel database, aturan presensi, perhitungan payroll, akses slip gaji, dan otentikasi peran:

```bash
node tests/run_all_tests.js
```

**Hasil Pengujian:**
- ✅ **Tahap 1: Verifikasi Skema**: 24 tabel wajib dan integritas relasi lolos 100%.
- ✅ **Tahap 2: Pengujian Endpoint API**: 16/16 skenario pengujian bisnis lolos 100%.

---

## 📖 Dokumentasi Terkait

- 📘 [Panduan Instalasi & Pengoperasian Lengkap](docs/setup.md)
- 📗 [Catatan Keputusan Bisnis Q01–Q11](docs/decisions.md)
- 📙 [Log Kemajuan & Verifikasi](docs/progress.md)
- 📕 [Panduan Backup & Rilis VPS](docs/release.md)

---

## 📄 Lisensi & Hak Cipta
Hak Cipta © 2026 **Sultan Arab**. Seluruh hak cipta dilindungi undang-undang.
Dikelola oleh Tim Pengembang Sultan Arab.
