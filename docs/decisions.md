# SULTAN ARAB APP — Catatan Keputusan Teknis & Arsitektur

Dokumen ini mencatat seluruh keputusan arsitektur, pilihan teknis, dan pemetaan status terhadap daftar pertanyaan terbuka **Q01–Q11** sesuai arahan pada [fulus.md](../fulus.md) dan [blueprint_fulu.md](../blueprint_fulu.md).

---

## 1. Keputusan Utama yang Diterapkan (2 Oktober 2026)

| No | Topik | Keputusan | Dasar Acuan |
|---|---|---|---|
| 1 | **Arsitektur Aplikasi** | Full Web Responsif (Web Phone & Web PC) dalam satu basis kode SPA terpadu. Port 3000. | Keputusan Pengguna 1 Oktober 2026 di `fulus.md` Bagian 2. Menggantikan Flutter & Supabase. |
| 2 | **Database** | PostgreSQL Mandiri Lokal (Port 5433 untuk cluster mandiri terisolasi, portabel ke VPS). Skema 24 tabel sesuai blueprint. | `fulus.md` Bagian 2 & `blueprint_fulu.md` Bagian 4. |
| 3 | **Backend** | Node.js + Express. Menyediakan API v1, session auth cookie HttpOnly, role authorization, Haversine GPS validator, dan audit log. | `blueprint_fulu.md` Bagian 2 & 9. |
| 4 | **Penyimpanan Berkas** | Direktori privat server `storage/attendance-photos` dan `storage/payslips` di luar public web. Path relatif disimpan di database. | `blueprint_fulu.md` Bagian 10. |
| 5 | **Identitas Visual** | Warna Merah Sultan (`#C90000`), Emas (`#EFB52B`), Putih (`#FFFFFF`), Latar (`#F6F7F9`). Logo resmi Mahkota Sultan Arab diintegrasikan dari `C:/Users/fahry-work/Documents/Sultan Arab/logo sultan arab.jpg`. | Mockup pengguna di `tampilan app fulus sultan arab.jpeg` & `fulus.md` Bagian 9. |
| 6 | **Pencegahan Duplikasi** | Menggunakan `idempotency_key` pada setiap transaksi absen masuk dan pulang. | `blueprint_fulu.md` Bagian 5 & 16. |
| 7 | **Pembersihan Data Uji** | Seluruh data cabang sintetis, data karyawan sintetis (Ahmad & Siti), serta nominal gaji uji telah dihapus permanen melalui migrasi `004_remove_test_data_and_shift_update.sql`. Basis data kini murni memuat entitas operasional resmi. | Permintaan pengguna 3 Okt 2026. |

---

## 2. Keputusan Resmi Bisnis yang Telah Diterapkan (Berdasarkan Jawaban Q01 – Q11)

| ID | Topik Keputusan | Status | Keputusan & Implementasi Teknis |
|---|---|---|---|
| **Q01** | Cabang & Koordinat GPS | **DITETAPKAN & AKTIF** | 1. **Kantor Pusat** (`HQ-BKS`, Bekasi): (Lat `-6.2122736`, Lon `107.0218103`).<br>2. **Cabang Cikarang** (`CBG-CKR`): (Lat `-6.3001269`, Lon `107.1638182`). Radius geofence default 150 meter.<br>3. **Dukungan Tambah Cabang**: Disediakan tombol interaktif `+ Cabang` pada dashboard pengelola lengkap dengan input koordinat, alamat, radius, dan pembuatan shift otomatis. |
| **Q02** | Jam Shift & Presensi | **DITETAPKAN & AKTIF** | - **Staff Kantor & Admin**: Non-shift (08:00 – 17:00).<br>- **Crew Toko**: Shift Pagi (08:00 – 17:00) & Shift Siang (**12:00 – 21:00**).<br>- Toleransi keterlambatan 15 menit.<br>- **Pemilihan shift diserahkan mandiri ke masing-masing personal crew** di form presensi.<br>- **Wajib hanya absen masuk; absen pulang tidak wajib (opsional)**. |
| **Q03** | Foto & Bukti Kehadiran | **DITETAPKAN & AKTIF** | Foto wajah atau foto lokasi dalam toko/kantor via kamera atau upload foto. Toko dilengkapi fasilitas Wi-Fi. |
| **Q04** | Jadwal Libur Tim Resmi | **DITETAPKAN & AKTIF** | - **Staff Kantor**: Fahry, Fauzi, Miftah (Libur Ahad).<br>- **Admin**: Eka (Libur Selasa).<br>- **Crew Toko Bekasi**: Adit (Senin), Mufti (Kamis), Kamal (Rabu).<br>- **Crew Toko Cikarang**: Milkan (Kamis), Refan (Selasa).<br>Tercatat pada tabel `day_off_rules` dan `employee_schedules`. |
| **Q05** | Kunjungan Luar (Uang Makan Dicabut) | **DICABUT 27 DES 2026 (ARSIP DB UTUH)** | Fitur uang makan Rp10.000 dihapus dari aplikasi, rekap, PDF, dan payroll per kebijakan kantor mulai periode `27 Des 2026` (`v1.7.0`). Sesi `>= 2026-12-27` diset `is_meal_allowance_eligible = false`; `604` sesi arsip `<= 2026-12-26` tetap utuh di kolom DB. Tombol **Kunjungan Luar** (`attendance_type = 'kunjungan_luar'`) tetap dipertahankan sebagai penanda bebas radius GPS. |
| **Q06** | Slip Gaji (Upload PDF) | **DITETAPKAN & AKTIF** | Pada akun Manager/Owner disediakan formulir/tombol upload PDF slip gaji untuk masing-masing staf. Berkas PDF disimpan aman di direktori privat server dan diunduh langsung oleh staf penerima. |
| **Q07** | Batasan Hak Akses | **DITETAPKAN & AKTIF** | Hanya **Manager (Fauzi) dan Owner** yang memiliki akses administratif sensitif (kalkulasi draft payroll, upload PDF slip gaji staf, input komisi manual, dan koreksi absensi). Finalisasi resmi dilakukan oleh Owner. |
| **Q08** | Input Komisi / Penyesuaian | **DITETAPKAN & AKTIF** | Disediakan form input modal di dashboard Manager/Owner untuk input komisi penjualan atau penyesuaian nominal sebelum payroll difinalisasi. |
| **Q09** | Retensi Foto Absensi | **DITETAPKAN & AKTIF** | Masa retensi foto ditetapkan **7 hari**. Skrip pembersihan `scripts/cleanup-old-photos.js` disediakan untuk menghapus file fisik foto yang melewati 7 hari. |
| **Q10** | Akses Tailscale & Ponsel | **DITETAPKAN & AKTIF** | Server Express berjalan pada host `0.0.0.0:3000` dan dapat diakses dari PC maupun HP yang terhubung ke Tailscale di alamat `http://100.84.77.41:3000`. |
| **Q011** | Notifikasi WhatsApp | **DITETAPKAN & AKTIF** | Tersedia tautan pesan langsung WhatsApp (`api.whatsapp.com/send?phone=...`) untuk mengingatkan staf saat slip PDF diterbitkan, serta modul HTTP gateway untuk integrasi pihak ketiga. |

---

## 3. Penyempurnaan Operasional WhatsApp, Staf Baru & Tabel Rekap Bulanan (6 Oktober 2026)

| No | Modul / Fitur | Status | Detail Implementasi & Perbaikan |
|---|---|---|---|
| 1 | **Kolom WhatsApp Tambah Karyawan** | **SELESAI & AKTIF** | Ditambahkan kolom `phone VARCHAR(50)` pada tabel `employees` via migrasi `006_add_employee_phone.sql`. Modal formulir "Tambah Karyawan Baru" kini memiliki input **Nomor WhatsApp / HP**. Sistem secara otomatis membuat akun login karyawan dan menyinkronkan profil WhatsApp sehingga staf baru langsung siap menerima notifikasi. |
| 2 | **Tombol WhatsApp Slip Gaji Staf** | **SELESAI & AKTIF** | Endpoint `GET /api/v1/payroll/staff-slips` kini mengambil nomor telepon dengan fallback `COALESCE(e.phone, p.phone)`. Setiap staf yang memiliki nomor WhatsApp langsung memiliki tombol **📲 WA** dengan tautan chat WhatsApp resmi. Jika ada staf lama yang belum memiliki nomor telepon, sistem menampilkan tombol interaktif **📲 + No WA** dan tombol edit (✎) yang memungkinkan pengelola memasukkan nomor WhatsApp staf dalam 1 klik tanpa meninggalkan halaman. |
| 3 | **Penyesuaian Ukuran Tabel Rekap Bulanan** | **SELESAI & AKTIF** | Tabel `#table-monthly-recap` dioptimalkan dengan padding kompak (`8px 10px`), ukuran font data yang proporsional (`0.82rem`), perataan tengah pada kolom numerik (Hadir, Kunjungan, Lembur, Terlambat, Jam Kerja), serta kolom **Aksi (Tombol Rincian)** yang diberi posisi `position: sticky; right: 0;` dengan bayangan halus. Tombol "Rincian" kini langsung terlihat jelas di layar pada semua resolusi tanpa harus scroll horizontal ke samping terlebih dahulu. |

---

## 4. Fitur Jadwal Libur Terkoneksi Database & Pembaruan Tabel Rekap Bulanan (6 Oktober 2026)

| No | Modul / Fitur | Status | Detail Implementasi & Perbaikan |
|---|---|---|---|
| 1 | **Kolom Jadwal Libur saat Tambah Karyawan** | **SELESAI & AKTIF** | Ditambahkan kolom `day_off VARCHAR(50) DEFAULT 'Ahad'` pada tabel `employees` via migrasi `007_add_employee_day_off.sql`. Modal "Tambah Karyawan Baru" menyertakan pilihan dropdown **Jadwal Libur Rutin** (Ahad s.d. Sabtu) yang tersimpan langsung ke PostgreSQL saat pendaftaran karyawan baru. |
| 2 | **Penggantian Kolom Terlambat Jadi Kolom Libur** | **SELESAI & AKTIF** | Pada tabel Rekapitulasi Kehadiran Bulanan (`#table-monthly-recap`) serta kartu ringkasan KPI, kolom "Terlambat" telah dihilangkan dan diganti menjadi kolom **"Libur"** (`totalLibur`). Sistem menghitung otomatis jumlah hari libur rutin mingguan setiap staf dalam bulan bersangkutan digabung dengan izin libur manual dari tabel `days_off`. Modal rincian staf juga menampilkan ringkasan **Hari Libur** dan badge **Libur Rutin**. |
| 3 | **Ketentuan Libur Tetap Dinamis & Terkini** | **SELESAI & AKTIF** | Ketentuan libur tetap pada tab Jadwal Shift kini di-render secara dinamis dari database (`renderDynamicDayOffRules(employees)`). Begitu karyawan baru ditambahkan atau jadwal libur diedit, ketentuan libur tim langsung otomatis terupdate secara real-time tanpa perlu hardcode manual. |
| 4 | **Sinkronisasi Edit Hari Libur di Database** | **SELESAI & AKTIF** | Disediakan endpoint `PATCH /api/v1/employees/:id/day-off` serta modal interaktif ubah jadwal libur (✎) pada tabel Master Karyawan. Setiap perubahan hari libur langsung tersimpan di PostgreSQL dan secara otomatis mempengaruhi ketentuan libur tim serta kalkulasi rekapitulasi kehadiran bulanan. |

---

## 5. Fitur Koreksi Jadwal Shift di Monitoring & Absen Pulang Kamera + GPS (7 Oktober 2026)

| No | Modul / Fitur | Status | Detail Implementasi & Teknis |
|---|---|---|---|
| 1 | **Koreksi Jadwal Shift pada Monitoring (Manager & Owner)** | **SELESAI & AKTIF** | • **Endpoint Backend**: `POST /api/v1/attendance/adjustments` diperluas untuk menerima parameter `new_shift_id`.<br>• **Database Sync**: Mengupdate `attendance_sessions.shift_id` untuk sesi hari ini serta melakukan upsert ke tabel `work_schedules (employee_id, work_date)` sehingga seluruh query jadwal dan rekap sinkron.<br>• **Audit Log**: Setiap perubahan shift dicatat di tabel `attendance_adjustments` dan `audit_logs` dengan aksi `ADJUST_ATTENDANCE_SHIFT` dan alasan audit.<br>• **UI Monitoring**: Pada tabel monitoring harian manager/owner (`#table-monitoring`), disediakan tombol **Koreksi** (✎). Modal koreksi menampilkan dropdown pilihan shift kerja aktif (Shift Pagi, Shift Siang, Shift Lembur, Non-Shift) yang otomatis terisi shift saat ini. Setelah disimpan, monitoring langsung memutakhirkan tampilan real-time. |
| 2 | **Kolom & Alur Absen Pulang (Hanya Kamera dan GPS Aktif)** | **SELESAI & AKTIF** | • **Alur Sederhana Karyawan**: Untuk presensi pulang, karyawan tidak perlu lagi memilih shift atau cabang (otomatis tersinkronisasi dari sesi masuk aktif). Form shift, cabang, dan tipe kehadiran disembunyikan/dinonaktifkan secara otomatis.<br>• **Hanya Kamera & GPS Aktif**: Antarmuka absen pulang hanya mengaktifkan tangkapan kamera (foto diri/lokasi) dan penanda lokasi GPS (latitude, longitude, akurasi).<br>• **Backend Fallback Otomatis**: Endpoint `POST /api/v1/attendance/check-out` memiliki resolusi cabang berlapis (`session.branch_id` -> `user.assignedBranchId` -> `employee_assignments`) sehingga request pulang dari klien hanya perlu memuat bukti foto dan koordinat GPS.<br>• **Monitoring & Riwayat**: Kolom **Jam Pulang** ditampilkan di tabel monitoring manajer/owner dan tabel riwayat absensi staf, lengkap dengan ringkasan jumlah staf yang sudah pulang. |

---

## 6. Fitur Hapus Karyawan dan Edit Nama Karyawan (Diperbarui 21 November 2026)

| No | Modul / Fitur | Status | Detail Implementasi & Teknis |
|---|---|---|---|
| 1 | **Edit Nama Karyawan (`PATCH /api/v1/employees/:id/name`)** | **SELESAI & AKTIF** | • **Akses UI**: Tombol pensil (✎) di sebelah nama staf pada tabel master karyawan serta tombol **`Edit Nama`** di kolom Aksi.<br>• **Modal Interaktif**: Modal pengubahan nama lengkap dan jabatan staf dengan validasi nama tidak boleh kosong.<br>• **Sinkronisasi Multi-Tabel**: Mengupdate `employees.name` dan `profiles.display_name` secara konsisten serta mencatat riwayat ke `audit_logs`.<br>• **Real-time Refresh**: Memperbarui tabel daftar karyawan, ketentuan libur tim, dan rekapitulasi gaji seketika tanpa reload halaman. |
| 2 | **Hapus Karyawan (`DELETE /api/v1/employees/:id`)** | **SELESAI & AKTIF** | • **Akses UI**: Tombol bahaya merah **`Hapus Karyawan`** *(sebelumnya `Kurang Karyawan`)* dengan ikon tempat sampah di kolom Aksi tabel karyawan.<br>• **Modal Konfirmasi Aman**: Modal peringatan merah yang mengonfirmasi identitas karyawan sebelum penghapusan dilakukan.<br>• **Integritas Riwayat Absensi & Payroll**: Jika karyawan memiliki rekam jejak absensi atau payroll historis, sistem secara cerdas melakukan *soft delete* (`active = false` pada `employees` dan `users`, serta membersihkan penugasan masa depan) sehingga data audit masa lalu tetap aman. Jika karyawan belum memiliki riwayat (misal salah input), sistem melakukan penghapusan bersih (*hard delete*).<br>• **Proteksi Keamanan Role**: Mencegah penghapusan akun Owner, mencegah penghapusan akun diri sendiri, dan mencegah Manager menghapus sesama Manager. |

## 7. Rekapitulasi Cut-Off 27–26, Analisa Bulanan & Download PDF (`v1.2.0`, 21 November 2026)
- Produksi berjalan di **`vps-sultanarab`** (`/home/ubuntu/sultan_arab_apps`, PM2 `sultan-app`, Cloudflare Tunnel `https://absen.sultanarab.store`).
- Cabang `HQ-BKS` diubah namanya menjadi **`Kantor Pusat`** (migrasi `009`).
- Periode Rekap Bulanan memakai **cut-off tanggal 27 bulan sebelumnya s.d. 26 bulan terpilih**, rincian per karyawan menampilkan tanggal lengkap, ditambah **Analisa Rekap Bulanan** dan endpoint **`GET /api/v1/attendance/monthly-recap/pdf`**.


