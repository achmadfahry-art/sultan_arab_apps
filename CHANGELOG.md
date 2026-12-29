# Changelog — SULTAN ARAB APP

Semua perubahan penting per rilis versi aplikasi absensi & payroll (`https://absen.sultanarab.store`).

---

## [v1.7.0] — 2026-12-29
### Penghapusan Fitur Uang Makan (Arsip Database Dipertahankan)
- **Kebijakan Kantor Baru (`27 Des 2026`):** Fitur uang makan dihapus dari seluruh antarmuka (Form Absen, Monitoring Harian, Riwayat Staf, Modal Koreksi, Rekap Bulanan, Modal Rincian, Draft Payroll, Detail Slip) dan ekspor PDF Rekap Bulanan untuk **semua periode**.
- **Arsip Database Utuh:** Kolom `attendance_sessions.is_meal_allowance_eligible` **tidak dihapus**. Data pra-kebijakan (`604` sesi, `2 Okt – 26 Des 2026`) dibiarkan utuh di database; sesi mulai periode berjalan (`>= 2026-12-27`, termasuk `27–29 Des 2026`) dinolkan (`false`).
- **Kunjungan Luar Tetap Dipertahankan:** Tombol `Kunjungan Luar` tetap aktif sebagai penanda bebas radius GPS toko (tanpa label/hitungan uang makan).
- **Perhitungan & API:** `attendance.js` selalu menyimpan `is_meal_allowance_eligible = false`; `recap.js` menghitung `totalUangMakan = 0` & menghapus ringkasan uang makan dari analisa; `payroll.js` meniadakan line `Uang Makan (Hadir Toko)` dari draft kalkulasi baru; `pdf.js` merapikan tata letak 4 KPI & kolom tanpa uang makan.

## [v1.6.8] — 2026-12-28
### Auto-Suggestion Kode Karyawan (`GET /api/v1/employees/next-code`)
- Menambahkan endpoint `GET /api/v1/employees/next-code` (Owner/Manager) yang membaca seluruh `employee_code` (aktif & nonaktif/arsip) untuk menghitung kode kosong berikutnya per prefix dengan menjaga lebar zero-padding (mis. `SA-CRW-09`, `SA-STF-04`, `SA-ADM-02`, `SA-HL-02`, `SA-CK-002`).
- Modal **Tambah Karyawan Baru** di `apps/web/app.js` kini mengisi otomatis saran kode berikutnya (hanya jika input belum diedit admin) dan menampilkan tombol pill saran kode per prefix untuk 1-klik isi cepat.

## [v1.6.7] — 2026-12-28
### Hardening Keamanan, Bugfix & Pemeliharaan Produksi (`vps-sultanarab`)
- **Isolasi `/storage`:** Static serving dibatasi hanya `/storage/avatars`; path lain di bawah `/storage/*` (`payslips/`, `attendance-photos/`) mengembalikan `404` sehingga slip gaji dan foto absensi hanya bisa diakses lewat endpoint terautentikasi.
- **CORS Allowlist & Sanitisasi Upload:** Mengganti `origin: true` menjadi allowlist origin (`absen.sultanarab.store`, localhost, atau `CORS_ORIGINS`), memvalidasi token `period_id`/`employee_id` & containment path pada Multer/download slip PDF, serta membersihkan `Content-Disposition` filename.
- **Validasi Duplikasi Kode Karyawan (`POST /api/v1/employees`):** Cek keunikan `employee_code` sebelum membuat user/profile dan tangani constraint `23505` sebagai `409 Conflict` berbahasa Indonesia.
- **Bugfix & Konsistensi:** Menghapus tag penutup `</script>` ganda di `apps/web/index.html`, menangani malformed JSON sebagai `400` di global error handler, mengganti URL IP Tailscale lama (`100.84.77.41:3000`) pada link WA/log startup ke `https://absen.sultanarab.store`, menambahkan guard path & `exitCode = 1` di `scripts/cleanup-old-photos.js`, serta membaca versi `/api/health` langsung dari `package.json`.
- **Otomasi VPS:** Menambahkan cron harian backup PostgreSQL + rotasi 7 hari dan cron retensi foto absensi 7 hari di `vps-sultanarab`.

## [v1.6.6] — 2026-11-30
- Memperbaiki flex overflow `.app-main` dan merapikan layout mobile dashboard agar lebih kompak (`ba4cade`), disertai gate Playwright mobile+desktop (`380f44e`).

## [v1.6.5] — 2026-11-30
- Perbaikan alignment table-stack, badge overflow, nav-tabs, dan search row di mobile (`db3bf11`).

## [v1.6.4] — 2026-11-28
- Penambahan HTTP security headers (CSP, HSTS, `nosniff`, `SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`) dan redirect HTTP→HTTPS domain publik (`62e0427`).

## [v1.6.0 – v1.6.3] — 2026-11-27
- Bento mockup parity untuk staff & management (`1cd247a`), ringkasan beranda manager (`f644850`), filter pills periode bulanan pada slip gaji staf (`3fcb2d0`), serta perbaikan keterbacaan, kontras WCAG, dan tabel monitoring full-width (`0689e29`).

## [v1.4.0 – v1.5.1] — 2026-11-27
- Redesign UI Gold Sand & Maroon dengan circular attendance dial & floating pill nav (`c422943`), dashboard Bento Royal Bronze/Terracotta 2-kolom desktop (`5394354`, `511ec1d`), plus auto-ensure periode cut-off `27–26` (`bf3fd30`) dan perbaikan audit checkout/kontras/a11y/filter (`2f99879`).

## [v1.3.1] — 2026-11-25
### Rilis Produksi (`vps-sultanarab` — PM2 `sultan-app`)
- **Status Otomatis `Libur` di Absensi & Override Masuk oleh Pengelola:**
  - `GET /api/v1/attendance/monitoring` & `GET /api/v1/attendance/me` otomatis mendeteksi jadwal libur rutin (`employees.day_off`) maupun libur khusus (`days_off`) dan menandai status hari tersebut sebagai **`Libur`** (tidak masuk hitungan `Belum Absen`).
  - `Owner` dan `Manager` dapat mengubah status **`Libur`** menjadi **`Hadir (Present)`** melalui tombol **Koreksi** di Monitoring Harian atau Rekap Bulanan ketika staf dibutuhkan masuk di hari liburnya.
- **Pembaruan Jadwal Libur Arida (`SA-HL-01`):** Diubah dari `Jumat` menjadi **`Kamis`** pada database produksi.

---

## [v1.3.0] — 2026-11-24
### Rilis Produksi (`vps-sultanarab` — PM2 `sultan-app`)
- **Fitur Lembur Berbasis Jam (`1–4` Jam) & Peniadaan `Shift Lembur` Baru (`010_overtime_hourly.sql`):**
  - Menambahkan kolom `overtime_hours` (`0–4`), `overtime_pay`, dan `overtime_note` pada `attendance_sessions` (data historis `Shift Lembur` lama tetap utuh).
  - Menonaktifkan `Shift Lembur` dari pilihan dropdown shift baru (`GET /api/v1/schedules/shifts` & pembuatan cabang baru di `branches.js`).
  - Menambahkan endpoint **`POST /api/v1/attendance/overtime`** bagi karyawan setelah absen masuk toko (`hadir`, maksimal `1x/hari`, ditolak untuk `kunjungan_luar`) dengan tarif baku: `1` jam = **Rp 15.000**, `2` jam = **Rp 30.000**, `3` jam = **Rp 50.000**, `4` jam = **Rp 65.000**.
  - Menambahkan tombol **`+ CATAT LEMBUR (1-4 JAM)`** di Beranda Karyawan (samping tombol Absen Pulang / status absen selesai).
  - Memperbarui `POST /api/v1/attendance/adjustments`, Rekap Bulanan, Modal Rincian, dan PDF (`recap.js`, `pdf.js`, `app.js`) untuk mendukung koreksi jam lembur (`0–4`) oleh `owner`/`manager` serta menampilkan total jam & upah lembur.

---

## [v1.2.1] — 2026-11-24
### Rilis Produksi (`vps-sultanarab` — PM2 `sultan-app`)
- **Edit Absensi Rekap Bulanan (Cut-Off `27–26` Berjalan):**
  - `POST /api/v1/attendance/adjustments` mendukung pembaruan **Tipe Kehadiran** (`hadir` / `kunjungan_luar`), **Status** (`present`, `late`, `incomplete`, `off`), dan **Shift**, serta otomatis memperbarui kelayakan uang makan (`is_meal_allowance_eligible`) dan mencatat jejak audit (`attendance_adjustments` + `audit_logs`).
  - Pembatasan tanggal wajib berada pada **periode cut-off `27–26` berjalan** (maksimal hari ini WIB); tanggal lampau di luar cut-off atau masa depan ditolak (`400`).
  - Akses khusus **`owner`** dan **`manager`** untuk seluruh cabang.
  - UI **Rekap Bulanan $\rightarrow$ Rincian Kehadiran** menampilkan tombol **`Edit`** per tanggal dan **`+ Koreksi / Input Tanggal`** untuk periode cut-off berjalan; status `off` dan `incomplete` ditampilkan akurat dan tidak dihitung durasi shift kerja.
  - Penambahan test otomatis [test_recap_cutoff_adjustment.js](tests/test_recap_cutoff_adjustment.js).

---

## [v1.2.0] — 2026-11-21
### Rilis Produksi (`vps-sultanarab` — PM2 `sultan-app`)
- **Perubahan Penamaan & Migrasi Cabang (`009_rename_headquarter_to_kantor_pusat.sql`):**
  - Mengubah penamaan cabang `HQ-BKS` dari `Head Quarter Bekasi (Pusat Grosir)` menjadi **`Kantor Pusat`** di database dan fallback frontend.
  - Mengubah label tombol dan modal konfirmasi **`Kurang Karyawan`** menjadi **`Hapus Karyawan`**.
- **Rekap Bulanan Cut-Off Tanggal `27` Bulan Sebelumnya s.d. `26` Bulan Ini (`apps/server/src/utils/recap.js`):**
  - Mengubah periode rekap bulanan dan perhitungan total hari libur agar mengikuti siklus tanggal `27` bulan lalu s.d. `26` bulan berjalan (mis. periode November = `27 Okt 2026 – 26 Nov 2026`).
  - Menetapkan default filter periode otomatis berdasarkan tanggal Asia/Jakarta (`>= 27` otomatis mengarah ke siklus bulan berikutnya).
- **Rincian Kehadiran Bertanggal Per Karyawan:**
  - Memperbaiki mismatch field `date` vs `work_date` pada API `daily_records`, menambahkan format tanggal Indonesia lengkap (`Sen, 18 Nov 2026`), jam masuk/pulang WIB, serta indikator status analisa per karyawan.
- **Analisa Rekap Bulanan & Tombol Download PDF (`apps/server/src/utils/pdf.js`):**
  - Menambahkan perhitungan analisa tim (`on_time_rate_pct`, rata-rata hadir & jam kerja, distribusi shift Pagi/Siang/Lembur, sorotan hadir tertinggi/terlambat/lembur terbanyak, dan ringkasan poin otomatis) serta panel **`Analisa Rekap Bulanan`** di UI.
  - Menambahkan endpoint **`GET /api/v1/attendance/monthly-recap/pdf`** (generator PDF 1.4 pure-Node tanpa dependensi tambahan) dan tombol **`Download PDF`** di halaman Rekap Bulanan.
- **Pembaruan Dokumentasi Produksi (`docs/production_cloudflare_deployment.md`, `README.md`, `docs/decisions.md`, `docs/progress.md`):**
  - Memperbarui rujukan server produksi ke **`vps-sultanarab`** (`VM-0-3-ubuntu`, PM2 `sultan-app`, PostgreSQL 18, Cloudflare Tunnel `cloudflared.service`) serta menghapus kredensial/token mentah dari dokumen.

---

> Rilis sebelumnya (`v1.0.0` pada `23 Okt 2026`, `v1.1.0` pada `23 Okt 2026`, `v1.1.1` & timezone fix pada `23–27 Okt 2026`) tercatat dalam riwayat commit Git branch `main`; snapshot tagging resmi dimulai pada **`v1.2.0`**.
