# Product Requirements Document (PRD)
## Aplikasi Web Sistem Penilaian Kinerja Karyawan Berbasis KPI

| Item | Keterangan |
|---|---|
| Nama Produk (working title) | KPI Performance Management System (KPIsys) |
| Versi Dokumen | 1.0 (Draft untuk review klien) |
| Status | Draft — menunggu persetujuan klien |
| Tanggal | 2026-02-14 |
| Jenis Produk | Aplikasi web internal (multi-user, role-based) |
| Fase | Fase 1 — MVP |
| Pemilik Dokumen | Tim Pengembang / Product |

### Riwayat Revisi

| Versi | Tanggal | Perubahan | Penulis |
|---|---|---|---|
| 0.1 | — | Kerangka awal | Tim |
| 1.0 | 2026-02-14 | Draft lengkap standar industri untuk presentasi klien | Tim |

---

## 1. Ringkasan Eksekutif & Tujuan Produk

### 1.1 Latar Belakang

Proses penilaian kinerja karyawan umumnya masih dijalankan dengan spreadsheet yang tersebar di banyak file dan banyak pemilik. Kondisi ini menimbulkan beberapa masalah klasik:

1. **Data tidak terpusat** — setiap divisi punya format sendiri, sehingga HR sulit membandingkan kinerja antar divisi.
2. **Rumus tidak konsisten** — bobot tidak selalu berjumlah 100%, perhitungan manual rawan salah, dan tidak ada jejak audit atas perubahan angka.
3. **Proses approval tidak terlacak** — status "sudah dinilai" atau "belum" tidak jelas, feedback atasan hilang di chat/email.
4. **Karyawan tidak tahu posisinya** — target dan realisasi tidak transparan, sehingga KPI tidak berfungsi sebagai alat bantu perbaikan kinerja.
5. **Pelaporan lambat** — rekapitulasi butuh waktu berhari-hari dan hasilnya tidak dapat dipertanggungjawabkan.

### 1.2 Tujuan Produk

| # | Tujuan | Indikator Keberhasilan (Success Metric) |
|---|---|---|
| G1 | Digitalisasi siklus penilaian KPI end-to-end | 100% karyawan aktif memiliki KPI yang disetujui pada setiap periode berjalan |
| G2 | Menjamin akurasi dan konsistensi perhitungan skor | 0 temuan selisih perhitungan otomatis vs. manual pada audit UAT |
| G3 | Menyediakan transparansi bagi karyawan | Karyawan dapat melihat target, realisasi, dan skor akhir mandiri tanpa bertanya ke HR |
| G4 | Mempercepat pelaporan manajemen | Waktu penyusunan laporan akhir periode turun dari hari menjadi < 5 menit (export langsung) |
| G5 | Menyediakan jejak audit (audit trail) | Setiap perubahan target, bobot, dan realisasi tercatat beserta aktor dan waktunya |

### 1.3 Target Pengguna

| Segmen | Jumlah (asumsi awal) | Kebutuhan Utama |
|---|---|---|
| HRD / Super Admin | 1–5 orang | Kontrol penuh atas master data, periode, bobot, dan laporan |
| Manager / Atasan Langsung | 10–50 orang | Menetapkan target tim, review capaian, memberi feedback |
| Karyawan (Staff) | 50–500 orang | Melihat KPI, input realisasi + bukti, melihat skor |
| Manajemen (read-only) | 1–10 orang | Melihat dashboard dan laporan agregat (opsional di MVP) |

### 1.4 Nilai Bisnis

- Menghemat waktu administratif HR dan manajer per siklus penilaian.
- Menjadikan penilaian kinerja **berbasis bukti** dan dapat diaudit, sehingga mengurangi potensi sengketa hasil penilaian.
- Menyediakan data dasar untuk keputusan promosi, remunerasi, dan pengembangan karyawan (fase lanjutan).

### 1.5 Di Luar Lingkup (Out of Scope) — v1.0

Secara eksplisit **tidak** termasuk dalam dokumen ini: penggajian/payroll, perhitungan bonus & pajak, manajemen cuti, rekrutmen, penilaian kompetensi 360 derajat, dan integrasi mesin absensi (dibahas sebagai kandidat fase 2 pada Bagian 6).

---

## 2. Role & Hak Akses Pengguna (RBAC)

### 2.1 Daftar Role

| Role | Deskripsi | Cakupan Data |
|---|---|---|
| **Super Admin / HRD** | Pemilik konfigurasi sistem dan master data | Seluruh perusahaan |
| **Manager / Atasan Langsung** | Penanggung jawab target dan review bawahan | Hanya bawahan langsung (direct report) |
| **Karyawan (Staff)** | Pelaksana KPI | Hanya data dirinya sendiri |
| *(Opsional)* **Executive Viewer** | Manajemen tingkat atas | Read-only seluruh perusahaan (dashboard & laporan) |

Catatan desain: seorang user dapat memiliki **lebih dari satu role** (misal Manager yang juga dinilai atasannya). Sistem memisahkan dua konteks: **"KPI Saya"** (sebagai karyawan) dan **"Tim Saya"** (sebagai manajer).

### 2.2 Matriks Hak Akses (Permission Matrix)

Keterangan: `C` = Create, `R` = Read, `U` = Update, `D` = Delete, `A` = Approve, `—` = tidak berhak.

| Modul / Aksi | Super Admin / HRD | Manager | Karyawan |
|---|---|---|---|
| Master Karyawan (CRUD) | CRUD | R (tim sendiri) | R (diri sendiri) |
| Master Divisi & Jabatan (CRUD) | CRUD | R | R |
| Struktur atasan–bawahan (hierarchy) | CRUD | R (tim sendiri) | R (dirinya) |
| Library / Template KPI | CRUD | CRU (template divisinya, dengan approval HR opsional) | R |
| Periode Penilaian (buat, aktifkan, tutup) | CRUD + aktivasi | R | R |
| Penetapan Target & Bobot KPI | R + override (dengan audit) | CRU (untuk bawahan) | R (setelah published) |
| Submit KPI untuk approval | — | — | U (milik sendiri) |
| Approve / Finalisasi KPI target | A (final override) | A | — |
| Input Realisasi Capaian | R | R | CU (milik sendiri, saat periode aktif) |
| Upload bukti/lampiran | R | R | C (milik sendiri) |
| Review & feedback capaian | R | RU + A | R |
| Lihat skor akhir | R (semua) | R (tim) | R (diri sendiri) |
| Dashboard analitik | R (seluruh perusahaan) | R (tim) | R (diri sendiri) |
| Laporan & Export (PDF/Excel) | R + Export (semua) | R + Export (tim) | R (diri sendiri, PDF) |
| Audit trail | R | R (tim) | R (diri sendiri) |
| Pengaturan sistem (grade band, capping) | CRUD | R | R |

### 2.3 Aturan Akses (Access Rules)

1. **Data scoping wajib di server side** — filter berdasarkan relasi atasan–bawahan dan `employee_id`, bukan hanya menyembunyikan menu di UI.
2. **Manager hanya dapat mengakses bawahan langsung** sesuai struktur hierarki yang berlaku pada periode tersebut (snapshot hierarki disimpan per periode, lihat 5.10).
3. **Karyawan tidak dapat melihat KPI rekan sejawat**, termasuk melalui export atau API.
4. **HRD dapat melakukan override** atas target/bobot/review yang sudah di-approve manager, namun wajib mengisi alasan dan tercatat di audit trail.
5. **Read-only lock**: setelah periode berstatus `Selesai` (closed), semua role hanya memiliki akses baca.
6. **Delegasi**: bila manager cuti/nonaktif, HRD dapat menetapkan *acting manager* untuk satu periode (fase 2, lihat Bagian 6).

---

## 3. Fitur Utama (Core Features)

### 3.1 Dashboard Analitik

**Tujuan:** Memberi gambaran cepat status penilaian dan sebaran kinerja.

**Konten dashboard (berbeda per role):**

| Widget | HRD | Manager | Karyawan |
|---|---|---|---|
| Kartu ringkasan: total karyawan dinilai / belum / menunggu review | Ya | Ya (tim) | — |
| Progres pengisian KPI (%) per divisi | Ya (semua divisi) | Ya (tim) | — |
| Progres pribadi (% KPI yang sudah diisi realisasinya) | — | — | Ya |
| Distribusi grade (A/B/C/D) — donut chart | Ya | Ya (tim) | — |
| Grafik perbandingan skor antar periode (line/bar) | Ya | Ya (tim) | Ya (pribadi) |
| Top 5 / Bottom 5 karyawan berdasarkan skor akhir | Ya | Ya (tim) | — |
| Daftar tugas menunggu aksi (to-do: submit, review, approve) | Ya | Ya | Ya |
| Skor akhir periode berjalan + status | — | Ya (tim) | Ya |

**Kebutuhan detail:**
- Filter global: periode penilaian, divisi, jabatan, grade.
- Semua angka agregat dihitung dari skor final; data periode berjalan ditandai **"sementara / provisional"**.
- Dashboard harus tetap responsif pada 500 karyawan (agregasi di query, bukan di client).
- Data export dari widget tabel (CSV/Excel) untuk HRD.

**Definisi Grade (dapat dikonfigurasi HRD):**

| Grade | Rentang Skor | Interpretasi |
|---|---|---|
| A | ≥ 90 | Sangat Baik / Exceeds Expectation |
| B | 75 – 89,99 | Baik / Meets Expectation |
| C | 60 – 74,99 | Cukup / Needs Improvement |
| D | < 60 | Kurang / Below Expectation |

### 3.2 Manajemen Periode Penilaian

**Tujuan:** Mengelola siklus penilaian secara terkontrol dengan status yang jelas.

**Jenis siklus:** Bulanan, Kuartalan (Q1–Q4), Semesteran (opsional), Tahunan.

**Atribut periode:**

| Field | Tipe | Keterangan |
|---|---|---|
| `period_id` | ID | Primary key |
| `name` | string | Contoh: "Q1 2026", "Januari 2026" |
| `type` | enum | `MONTHLY`, `QUARTERLY`, `SEMESTER`, `ANNUAL` |
| `start_date` / `end_date` | date | Rentang periode penilaian |
| `deadline_input` | date | Batas akhir input realisasi oleh karyawan |
| `deadline_review` | date | Batas akhir review manager |
| `status` | enum | `DRAFT`, `ACTIVE`, `REVIEW`, `CLOSED` |
| `locked_at` | timestamp | Waktu periode ditutup |
| `created_by` | user_id | HRD |

**Status lifecycle:**

```
DRAFT ──(aktifkan)──> ACTIVE ──(tutup input)──> REVIEW ──(finalisasi)──> CLOSED
  │                      │                        │
  └──(hapus/edit)──      └──(buka kembali oleh HRD)──┘
```

| Status | Arti | Yang Boleh Dilakukan |
|---|---|---|
| `DRAFT` | Periode disiapkan, belum terlihat karyawan | HRD menyiapkan template, target bisa di-set manager, belum bisa input realisasi |
| `ACTIVE` | Periode berjalan | Karyawan input realisasi & upload bukti; manager review berjalan |
| `REVIEW` | Input ditutup, fokus approval | Karyawan read-only; manager melakukan review/approve |
| `CLOSED` | Periode selesai & terkunci | Semua read-only; laporan final tersedia |

**Aturan:**
- Hanya **satu periode** berjenis sama yang boleh `ACTIVE` pada satu waktu (misal hanya satu "Bulanan" aktif).
- Periode `DRAFT` dapat dihapus; periode `ACTIVE` tidak dapat dihapus, hanya dapat ditutup.
- Transisi status wajib tercatat di audit trail (siapa, kapan, dari status apa ke apa).
- Membuka kembali periode `CLOSED` hanya bisa dilakukan HRD dengan alasan tertulis (re-open log).

### 3.3 Master & Template KPI

**Tujuan:** Menghindari pengetikan ulang indikator; menjaga konsistensi indikator antar periode dan antar karyawan dengan jabatan serupa.

**Konsep data:**

| Entitas | Fungsi |
|---|---|
| **KPI Library (Master Indicator)** | Kumpulan definisi indikator: nama, deskripsi, satuan, tipe (max/cost), formula, divisi/jabatan pemilik, default bobot |
| **KPI Template** | Kumpulan indikator library yang dibundel untuk satu jabatan/divisi, siap di-*apply* ke karyawan |
| **KPI Assignment (KPI Karyawan)** | Salinan indikator yang sudah ditetapkan untuk seorang karyawan pada periode tertentu (snapshot, tidak berubah bila library diubah) |

**Field KPI Library:**

| Field | Keterangan |
|---|---|
| `code` | Kode unik indikator (mis. `SLS-REV-01`) |
| `name` | Nama indikator (mis. "Pencapaian Target Penjualan") |
| `description` | Definisi & cara pengukuran yang disepakati |
| `division_id` / `position_id` | Kepemilikan template (boleh kosong = umum) |
| `unit` | Satuan: `%, Rp, unit, hari, kali, orang, jam` |
| `kpi_type` | `MAXIMIZE` (semakin tinggi semakin baik) atau `MINIMIZE`/cost (semakin rendah semakin baik) |
| `default_target` | Target default |
| `default_weight` | Bobot default (%) |
| `data_source` | Manual / (fase 2: integrasi) |
| `is_active` | Soft delete flag |

**Fitur:**
- CRUD library (HRD); Manager dapat membuat/mengubah indikator untuk divisinya dengan status *pending approval* HRD (opsional, dapat dikonfigurasi).
- Duplikasi template antar periode ("Salin dari periode sebelumnya") dengan opsi menyesuaikan target.
- Pencarian & filter library berdasarkan divisi, jabatan, satuan, tipe.
- Import massal library via Excel/CSV (template unduhan disediakan).
- Perubahan pada library **tidak** mengubah KPI yang sudah di-assign pada periode berjalan (immutability via snapshot).

### 3.4 Penetapan Target & Pembobotan (Weighting)

**Tujuan:** Manager/HRD menetapkan indikator, target, satuan, dan bobot untuk setiap karyawan pada suatu periode.

**Field KPI Assignment:**

| Field | Wajib | Keterangan |
|---|---|---|
| `employee_id` | Ya | Karyawan yang dinilai |
| `period_id` | Ya | Periode penilaian |
| `kpi_library_id` | Tidak | Referensi ke library (null bila custom) |
| `indicator_name` | Ya | Nama indikator (snapshot) |
| `kpi_type` | Ya | `MAXIMIZE` / `MINIMIZE` |
| `unit` | Ya | Satuan |
| `target_value` | Ya | Angka target (> 0) |
| `weight` | Ya | Bobot dalam persen, 0 < w ≤ 100, maks 2 desimal |
| `capping_percent` | Ya | Batas maksimal pencapaian (default 120%) |
| `measurement_method` | Ya | Penjelasan cara hitung/sumber data |
| `assigned_by` | Ya | Manager/HRD |
| `status` | Ya | `DRAFT` / `PENDING_APPROVAL` / `APPROVED` / `REJECTED` |

**Alur kerja:**
1. Manager memilih karyawan + periode.
2. Manager memilih dari library/template atau menambah indikator custom.
3. Manager mengisi target, satuan, tipe, dan bobot.
4. Sistem memvalidasi **total bobot = 100%** secara real-time (indikator total bobot di UI, misal progress bar).
5. Manager submit → status `PENDING_APPROVAL`; karyawan dapat melihat (opsional dikonfigurasi: tampil setelah approved).
6. Karyawan dapat mengajukan *disagreement/komentar* atas target (fase 2; di MVP cukup komentar tertulis).
7. Manager/HRD approve → status `APPROVED`, target terkunci untuk periode tersebut.

**Aturan pembobotan:**
- Total bobot per karyawan per periode **wajib tepat 100%** (toleransi 0; input maksimal 2 desimal, misal 33,33 + 33,33 + 33,34).
- Jumlah indikator per karyawan: minimal 3, maksimal 15 (dapat dikonfigurasi).
- Setiap indikator harus memiliki target > 0 dan satuan.
- Duplikasi indikator dalam satu karyawan/periode ditolak.
- Setelah target `APPROVED`, perubahan hanya dapat dilakukan HRD dengan alasan & audit log.

### 3.5 Input Realisasi & Logika Perhitungan Skor

**Tujuan:** Karyawan mengisi capaian aktual beserta bukti; sistem menghitung skor secara otomatis dan konsisten.

**Field realisasi:**

| Field | Wajib | Keterangan |
|---|---|---|
| `actual_value` | Ya | Angka capaian aktual |
| `achievement_note` | Tidak | Penjelasan/kendala |
| `attachments` | Tidak (wajib jika dikonfigurasi) | Bukti: PDF, JPG, PNG, XLSX; maks 10 MB/file, maks 5 file per KPI |
| `submitted_at` | Auto | Waktu submit |
| `status` | Auto | `DRAFT` / `SUBMITTED` / `REVIEWED` / `APPROVED` |

**Logika perhitungan (inti sistem):**

Untuk KPI **MAXIMIZE** (semakin tinggi semakin baik):

```
raw_achievement = (actual_value / target_value) × 100%
```

Untuk KPI **MINIMIZE / cost** (semakin rendah semakin baik, misal keterlambatan, jumlah komplain, biaya):

```
raw_achievement = (target_value / actual_value) × 100%
```

Penanganan nilai khusus:
- Jika `actual_value = 0` pada KPI MINIMIZE → `raw_achievement` dianggap **120%** (capped), karena capaian sempurna.
- Jika `target_value = 0` → tidak diizinkan (validasi input target > 0).
- Jika `actual_value = 0` pada KPI MAXIMIZE → `raw_achievement = 0%`.

**Capping:**

```
achievement_capped = MIN(raw_achievement, capping_percent)
```
Default `capping_percent = 120%` (dapat dikonfigurasi global per periode oleh HRD). Tujuan: mencegah satu indikator mendominasi skor total.

**Skor per indikator & skor total:**

```
score_per_kpi = achievement_capped × (weight / 100)
total_score   = Σ score_per_kpi  (seluruh indikator karyawan pada periode)
```

Contoh perhitungan:

| Indikator | Tipe | Target | Realisasi | Bobot | Raw | Capped | Skor |
|---|---|---|---|---|---|---|---|
| Penjualan | MAX | 100 jt | 110 jt | 40% | 110% | 110% | 44,00 |
| Komplain pelanggan | MIN | 10 kasus | 5 kasus | 30% | 200% | **120%** | 36,00 |
| Ketepatan laporan | MAX | 20 laporan | 18 laporan | 30% | 90% | 90% | 27,00 |
| **Total** | | | | **100%** | | | **107,00** |

**Catatan penting:** Karena capping 120% dan bobot total 100%, skor maksimum teoretis adalah **120**. Bila kebijakan perusahaan menghendaki skala 0–100, HRD dapat menetapkan `capping_percent = 100%` atau mengaktifkan opsi *normalisasi skor* (lihat 5.6).

**Fitur pendukung:**
- Kalkulasi otomatis (real-time preview) sebelum karyawan submit.
- Simpan draft realisasi sebelum submit.
- Riwayat perubahan realisasi (versi + audit log).
- Indikator visual: badge "tercapai / di bawah target / melebihi target".

### 3.6 Alur Persetujuan (Approval Workflow) & Feedback

**Status workflow (per KPI assignment / per periode karyawan):**

```
DRAFT ──submit──> SUBMITTED ──review manager──> REVIEWED ──approve──> APPROVED (Final)
  ^                    │                            │
  └──revisi (dikembalikan)──┴────────────────────────┘
```

| Status | Aktor | Aksi yang Tersedia |
|---|---|---|
| `DRAFT` | Karyawan | Edit realisasi, upload bukti, submit |
| `SUBMITTED` | Manager | Review, beri catatan, kembalikan (revisi) atau teruskan |
| `REVIEWED` | Manager | Approve (finalisasi) atau kembalikan |
| `APPROVED` | — | Terkunci; hanya HRD dapat membuka dengan alasan |

**Kebutuhan feedback:**
- Field `manager_note` (catatan evaluasi kualitatif) — wajib diisi saat approve.
- Field `employee_rebuttal` (tanggapan karyawan) — opsional, dapat dikonfigurasi aktif.
- Rating kualitatif opsional per karyawan: `Outstanding / Exceeds / Meets / Below / Poor` (fase 2 sebagai bagian penilaian kompetensi).
- Semua catatan tampil pada halaman detail KPI dan pada laporan PDF (bagian lampiran feedback).
- Notifikasi in-app untuk setiap perubahan status (fase 2: email/WA).

**Approval tingkat dua (opsional):** HRD dapat mengaktifkan *HRD final check* sebelum periode ditutup (four-eye principle). Jika aktif, `APPROVED` oleh manager menjadi `APPROVED_BY_MANAGER` → `FINALIZED_BY_HRD`.

### 3.7 Laporan & Export Data

**Tujuan:** Menyediakan rekapitulasi skor akhir yang siap dipakai untuk rapat manajemen dan audit.

**Jenis laporan:**

| Laporan | Isi | Akses |
|---|---|---|
| Rekap Skor Akhir per Periode | Skor total, grade, peringkat, status approval per karyawan | HRD, Manager (tim) |
| Detail KPI per Karyawan | Indikator, target, realisasi, bobot, skor, catatan | HRD, Manager, Karyawan (diri) |
| Rekap per Divisi | Rata-rata skor, distribusi grade, jumlah karyawan | HRD, Manager |
| Tren Antar Periode | Perbandingan skor per periode per karyawan/divisi | HRD, Manager |
| Laporan Feedback | Kumpulan catatan evaluasi manager | HRD, Manager, Karyawan (diri) |
| Audit Log | Riwayat perubahan data kritikal | HRD |

**Kebutuhan export:**
- **Excel (.xlsx)** — multi-sheet (Rekap, Detail KPI, Distribusi Grade), header berisi nama periode & tanggal cetak.
- **PDF** — layout formal dengan logo perusahaan, kop, tanda tangan (nama & jabatan atasan/HRD), dan footer nomor halaman.
- Export mengikuti filter aktif (periode, divisi, jabatan, grade).
- File export besar (> 1.000 baris) diproses sebagai *background job* dan diunduh via tautan (fase 2; MVP dibatasi hingga 1.000 baris per export).
- Nama file: `Rekap-KPI_<Periode>_<Divisi>_<YYYYMMDD>.xlsx`.

---

## 4. Alur Pengguna Utama (User Flow)

### 4.1 Alur End-to-End (Happy Path)

| Tahap | Aktor | Aktivitas | Output / Status |
|---|---|---|---|
| **0. Setup awal** | Super Admin / HRD | Setup master data: perusahaan, divisi, jabatan, karyawan, hierarki atasan–bawahan, akun & role, grade band, capping default | Master data siap |
| **1. Siapkan periode** | HRD | Buat periode (mis. Q1 2026), tentukan tanggal, deadline input & review → simpan sebagai `DRAFT` | Periode `DRAFT` |
| **2. Siapkan library/template** | HRD | Susun/validasi KPI library & template per divisi/jabatan | Template siap |
| **3. Tetapkan target** | Manager | Pilih bawahan → apply template → sesuaikan target, satuan, tipe, bobot (validasi total 100%) → submit | Assignment `PENDING_APPROVAL` |
| **4. Aktifkan periode** | HRD | Validasi semua karyawan memiliki target 100% → aktifkan periode | Periode `ACTIVE`, target `APPROVED` |
| **5. Input realisasi** | Karyawan | Buka "KPI Saya" → isi realisasi per indikator + catatan + upload bukti → simpan draft → submit | Realisasi `SUBMITTED` |
| **6. Review manager** | Manager | Buka "Tim Saya" → periksa realisasi & bukti → beri catatan evaluasi → kembalikan untuk revisi atau lanjutkan | `REVIEWED` / kembali ke `DRAFT` |
| **7. Approval** | Manager (opsional HRD) | Approve capaian → skor final terkunci | `APPROVED` |
| **8. Tutup periode** | HRD | Ubah status ke `REVIEW`, pastikan semua approved, lalu `CLOSED` (locked) | Periode `CLOSED`, skor final |
| **9. Lihat hasil** | Semua role | Karyawan lihat skor & feedback; Manager lihat rekap tim; HRD lihat dashboard & laporan | Skor akhir + grade |
| **10. Export** | HRD / Manager | Export rekap ke Excel/PDF untuk rapat & arsip | File laporan |

### 4.2 Alur Alternatif & Exception

| Skenario | Penanganan |
|---|---|
| Karyawan baru masuk di tengah periode | HRD/Manager menetapkan KPI *pro-rated* (periode parsial) atau menandai karyawan sebagai `NOT_APPLICABLE` untuk periode tersebut |
| Karyawan resign / mutasi di tengah periode | Data periode berjalan tetap dihitung sampai tanggal efektif; HRD menandai status kepegawaian dan menutup akses |
| Manager berubah di tengah periode | Penilaian tetap mengikuti hierarki snapshot periode; HRD dapat menetapkan reviewer pengganti |
| Karyawan tidak submit hingga deadline | Status tetap `DRAFT`; sistem menandai `OVERDUE`; HRD dapat mengizinkan *late submission* dengan catatan |
| Manager tidak review hingga deadline | HRD mendapat daftar eskalasi; HRD dapat melakukan review atas nama manager (dengan audit) |
| Target ditolak karyawan | Karyawan mengisi komentar; Manager/HRD merevisi target sebelum periode aktif |
| Periode sudah ditutup tapi ada koreksi | HRD membuka kembali periode (`re-open`) dengan alasan → koreksi → tutup kembali; semua tercatat di audit log |

### 4.3 User Flow Ringkas (teks diagram)

```
[HRD: Setup master data]
        │
        ▼
[HRD: Buat periode (DRAFT)] ──► [HRD/Manager: Set target & bobot]
        │                                   │
        │                                   ▼
        │                        [Validasi total bobot = 100%]
        │                                   │
        ▼                                   ▼
[HRD: Aktifkan periode (ACTIVE)] ◄── [Approve target]
        │
        ▼
[Karyawan: Input realisasi + bukti] ──► [SUBMITTED]
        │
        ▼
[Manager: Review + catatan] ──► (revisi?) ──► kembali ke Karyawan
        │
        ▼
[Manager: Approve (APPROVED/Final)]
        │
        ▼
[HRD: Tutup periode (REVIEW → CLOSED)]
        │
        ▼
[Skor akhir + Grade] ──► [Dashboard & Laporan] ──► [Export PDF/Excel]
```

---

## 5. Aturan Bisnis & Edge Cases

### 5.1 Validasi Pembobotan

| ID | Aturan |
|---|---|
| BR-01 | Total bobot seluruh KPI seorang karyawan pada satu periode **wajib tepat 100%**. Sistem memblokir submit bila ≠ 100%. |
| BR-02 | Bobot per indikator harus > 0 dan ≤ 100, maksimal 2 desimal. |
| BR-03 | Indikator dengan bobot 0 ditolak (hapus indikator bila tidak relevan). |
| BR-04 | Minimal 3 indikator dan maksimal 15 indikator per karyawan per periode. |
| BR-05 | Duplikasi indikator dalam satu karyawan/periode ditolak. |
| BR-06 | Target wajib > 0; satuan wajib dipilih dari daftar; metode pengukuran wajib diisi. |

### 5.2 Validasi Input Realisasi

| ID | Aturan |
|---|---|
| BR-07 | Realisasi hanya dapat diinput saat periode `ACTIVE`. |
| BR-08 | Realisasi wajib berupa angka ≥ 0; tidak boleh negatif atau bukan numerik. |
| BR-09 | Realisasi tidak dapat melebihi **300% dari target** (hard limit, dapat dikonfigurasi) — mencegah salah input seperti kelebihan nol. |
| BR-10 | Upload bukti: format PDF/JPG/PNG/XLSX, maks 10 MB per file, maks 5 file per indikator. |
| BR-11 | Setelah `SUBMITTED`, realisasi tidak dapat diubah kecuali dikembalikan oleh manager. |

### 5.3 Capping & Perhitungan

| ID | Aturan |
|---|---|
| BR-12 | `achievement_capped = MIN(raw_achievement, capping_percent)`; default capping 120%, dapat diatur per periode oleh HRD. |
| BR-13 | Skor maksimum per indikator = `capping_percent × weight / 100`. |
| BR-14 | KPI MINIMIZE: rumus `(target / actual) × 100%`; `actual = 0` dianggap capaian maksimum (capped). |
| BR-15 | Pembulatan skor akhir: 2 desimal (half-up). Grade dihitung dari skor final yang sudah dibulatkan. |
| BR-16 | Perubahan capping pada periode `ACTIVE` hanya boleh dilakukan sebelum ada realisasi `SUBMITTED`; setelahnya perubahan berlaku pada periode berikutnya. |
| BR-17 | Skor yang sudah `APPROVED` bersifat **immutable**; setiap koreksi harus melalui prosedur re-open. |

### 5.4 Penguncian Data (Data Locking)

| ID | Aturan |
|---|---|
| BR-18 | Periode `CLOSED` mengunci seluruh data (target, bobot, realisasi, skor, catatan) — read-only untuk semua role. |
| BR-19 | Re-open periode hanya oleh HRD, wajib alasan ≥ 20 karakter, tercatat di audit log, dan status kembali ke `REVIEW`. |
| BR-20 | Data KPI yang sudah di-assign bersifat **snapshot**: perubahan pada library KPI tidak mempengaruhi periode lampau. |
| BR-21 | Soft delete untuk karyawan/divisi/jabatan; data historis penilaian tetap utuh dan tetap dapat dilaporkan. |
| BR-22 | Audit log tidak dapat diubah/dihapus oleh role mana pun (append-only). |

### 5.5 Edge Cases Tambahan

| ID | Kasus | Penanganan |
|---|---|---|
| EC-01 | Karyawan pindah divisi di tengah periode | Penilaian mengikuti divisi & atasan pada awal periode (snapshot); HRD dapat melakukan override |
| EC-02 | Karyawan memiliki dua atasan (matrix organization) | Ditunjuk satu *primary manager* sebagai penilai; atasan kedua hanya dapat melihat |
| EC-03 | Target diubah setelah karyawan input realisasi | Diblokir; harus melalui re-open/revisi dengan audit |
| EC-04 | Karyawan resign sebelum periode selesai | HRD menandai `INACTIVE`; skor dihitung parsial atau `N/A` sesuai kebijakan, tetap tersimpan untuk arsip |
| EC-05 | Karyawan tidak memiliki KPI pada periode aktif | Muncul di daftar *exception* HRD; tidak masuk perhitungan distribusi grade |
| EC-06 | Dua user mengedit data yang sama bersamaan | Optimistic locking (`updated_at`/versi); request kedua ditolak dengan pesan "data telah diubah, muat ulang" |
| EC-07 | Periode tumpang tindih (overlap) dengan tipe sama | Ditolak saat pembuatan periode |
| EC-08 | Deadline input lewat tetapi periode belum ditutup HRD | Input diblokir otomatis (`OVERDUE`), kecuali HRD membuka *late submission* |
| EC-09 | Nama indikator diubah di library setelah assignment | Assignment tidak berubah (snapshot); perubahan hanya berlaku untuk assignment baru |
| EC-10 | Total bobot 100% tetapi terdapat indikator tanpa target | Ditolak (BR-06) |
| EC-11 | Nilai realisasi desimal (mis. 99,5%) | Diizinkan; pembulatan hanya pada tampilan skor akhir |
| EC-12 | Export diminta saat periode belum `CLOSED` | Diizinkan, tetapi file diberi watermark **"PROVISIONAL — belum final"** |

### 5.6 Kebijakan Normalisasi Skor (opsional, dapat dikonfigurasi)

Bila perusahaan ingin skala 0–100 mutlak meskipun capping 120%, tersedia opsi:

```
total_score_normalized = (total_score / (capping_percent)) × 100
```

Konfigurasi ini bersifat global per periode dan harus ditetapkan **sebelum** periode `ACTIVE`. Default MVP: **nonaktif** (skala mengikuti capping).

---

## 6. Non-Functional Requirements & Scope MVP

### 6.1 Non-Functional Requirements (NFR)

| Kategori | Requirement | Target |
|---|---|---|
| **Performance** | Waktu muat halaman utama | < 2 detik (P95) pada 500 karyawan & 5.000 assignment |
| | Waktu kalkulasi skor periode (500 karyawan) | < 10 detik (batch/background) |
| | Waktu respons API | < 500 ms (P95) |
| **Scalability** | Kapasitas data | 1.000 karyawan, 10 periode/tahun, 3 tahun histori |
| **Availability** | Uptime | ≥ 99% per bulan (jam kerja) |
| **Security** | Autentikasi | Login email + password (hash bcrypt/argon2), opsi SSO/Google Workspace di fase 2 |
| | Otorisasi | RBAC + data scoping di server side |
| | Transport | HTTPS/TLS 1.2+ |
| | Session | Timeout idle 30 menit; maks 3 sesi aktif per user (konfigurabel) |
| | File upload | Validasi MIME & ekstensi, scan malware (fase 2), URL akses bertanda tangan (signed URL) |
| | Password policy | Min 8 karakter, kombinasi huruf & angka; rate limit login 5 percobaan/menit |
| **Audit & Compliance** | Audit log | Semua aksi CUD pada data kritikal; retensi ≥ 3 tahun |
| | Data pribadi | Mengikuti UU PDP: data minimization, hak akses & koreksi, retensi terbatas |
| **Reliability & Backup** | Backup database | Harian, retensi 30 hari; uji restore bulanan |
| | Recovery | RPO ≤ 24 jam, RTO ≤ 4 jam |
| **Usability** | Bahasa | UI Bahasa Indonesia (struktur i18n disiapkan untuk EN) |
| | Responsif | Desktop-first; mobile responsive untuk input realisasi & approval |
| | Aksesibilitas | Kontras WCAG AA, navigasi keyboard pada form utama |
| **Compatibility** | Browser | 2 versi terakhir Chrome, Edge, Firefox, Safari |
| **Observability** | Logging & monitoring | Error tracking, log terstruktur, health check endpoint |
| **Maintainability** | Test coverage | ≥ 70% untuk modul kalkulasi skor & validasi bobot (unit test wajib) |

### 6.2 Prioritas Fitur (MoSCoW) & Scope MVP

**Fase 1 — MVP (Wajib)**

| # | Fitur | Prioritas |
|---|---|---|
| 1 | Autentikasi & RBAC (3 role) | Must |
| 2 | Master data: karyawan, divisi, jabatan, hierarki atasan–bawahan | Must |
| 3 | Manajemen periode (Bulanan, Kuartalan, Tahunan) + status lifecycle | Must |
| 4 | KPI library & template dasar (CRUD + apply ke karyawan) | Must |
| 5 | Penetapan target, satuan, tipe KPI, bobot + validasi 100% | Must |
| 6 | Input realisasi + upload bukti | Must |
| 7 | Mesin kalkulasi skor (MAXIMIZE/MINIMIZE, capping) | Must |
| 8 | Approval workflow (Draft → Submitted → Reviewed → Approved) + catatan evaluasi | Must |
| 9 | Penguncian periode & audit log dasar | Must |
| 10 | Dashboard analitik dasar (progres, distribusi grade, perbandingan periode) | Must |
| 11 | Laporan rekap skor + export Excel & PDF | Must |
| 12 | Notifikasi in-app (badge & to-do list) | Should |

**Fase 2 — Pengembangan Lanjutan (Should/Could)**

| # | Fitur | Catatan |
|---|---|---|
| 1 | Notifikasi email & WhatsApp (gateway) | Reminder deadline, status approval |
| 2 | Integrasi absensi / HRIS / ERP (API) | Auto-fill realisasi KPI tertentu (mis. kehadiran, keterlambatan) |
| 3 | Import/export master data massal (Excel) | Untuk onboarding 500+ karyawan |
| 4 | KPI cascading (KPI perusahaan → divisi → individu) | Alignment strategi |
| 5 | Penilaian kompetensi / 360 feedback | Melengkapi KPI |
| 6 | Kalibrasi rating & *forced distribution* | Panel kalibrasi antar manajer |
| 7 | Delegasi & *acting manager* | Kontinuitas approval |
| 8 | SSO / Google Workspace / Microsoft Entra | Keamanan & kenyamanan |
| 9 | Mobile app / PWA | Input realisasi via mobile |
| 10 | Executive viewer dashboard & analitik lanjutan (BI) | Untuk manajemen |
| 11 | Personal Development Plan (PDP) & rekomendasi training | Tindak lanjut hasil penilaian |
| 12 | Multi-bahasa (EN) & multi-company/tenant | Skala organisasi |

**Won't (v1.0):** Payroll, perhitungan bonus/insentif, manajemen cuti, rekrutmen, penilaian 360 penuh, mobile native app.

### 6.3 Asumsi & Dependensi

1. Klien menyediakan struktur organisasi, daftar karyawan, dan hierarki atasan–bawahan dalam bentuk Excel pada saat kickoff.
2. Klien menyetujui kebijakan pembobotan (100%) dan capping (120%) sebelum periode pertama dijalankan.
3. Keputusan kebijakan grade band (A/B/C/D) disediakan HRD; sistem menyediakan default yang dapat diubah.
4. Satu instance aplikasi melayani satu perusahaan (single tenant) di MVP.
5. Email perusahaan tersedia untuk keperluan notifikasi (fase 2).
6. Data historis penilaian sebelum sistem berjalan tidak dimigrasi (hanya periode setelah go-live), kecuali disepakati lain.

### 6.4 Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Resistensi karyawan terhadap transparansi skor | Adopsi rendah | Sosialisasi, komunikasi target sebelum aktif, opsi tampil target setelah approval |
| Data master (hierarki) tidak akurat | Penilaian salah orang | Validasi HRD + preview struktur organisasi sebelum periode aktif |
| Perubahan kebijakan bobot/capping di tengah periode | Skor tidak konsisten | Kunci konfigurasi sebelum `ACTIVE`; perubahan hanya untuk periode berikutnya |
| Beban review manajer menumpuk di akhir periode | Keterlambatan | Reminder in-app, dashboard to-do, eskalasi ke HRD |
| Salah input realisasi (kelebihan nol) | Skor tidak wajar | Hard limit 300% dari target + preview skor sebelum submit |

### 6.5 Kriteria Penerimaan (Definition of Done — MVP)

1. HRD dapat membuat periode, mengaktifkan, dan menutupnya; data terkunci setelah `CLOSED`.
2. Manager dapat menetapkan ≥ 3 KPI dengan total bobot 100% untuk setiap bawahan; sistem menolak total ≠ 100%.
3. Karyawan dapat menginput realisasi + bukti; skor otomatis terhitung sesuai rumus MAXIMIZE/MINIMIZE dan capping.
4. Manager dapat review, memberi catatan evaluasi, dan approve; status berubah sesuai workflow.
5. Skor akhir + grade tampil di dashboard dan dapat diexport ke Excel & PDF.
6. Seluruh perubahan data kritikal tercatat di audit log (aktor, waktu, nilai lama, nilai baru).
7. Karyawan tidak dapat mengakses data karyawan lain (diverifikasi pada UAT).

### 6.6 Glosarium

| Istilah | Definisi |
|---|---|
| **KPI** | Key Performance Indicator — indikator terukur untuk menilai pencapaian kinerja |
| **Bobot (Weight)** | Porsi kontribusi suatu indikator terhadap skor total (total = 100%) |
| **MAXIMIZE** | Tipe KPI di mana nilai lebih tinggi lebih baik (mis. penjualan) |
| **MINIMIZE / Cost** | Tipe KPI di mana nilai lebih rendah lebih baik (mis. komplain, keterlambatan) |
| **Capping** | Batas maksimum persentase pencapaian yang dihitung ke skor (default 120%) |
| **Snapshot** | Salinan data pada saat penetapan, tidak berubah walau sumber aslinya diubah |
| **Grade** | Klasifikasi skor akhir (A/B/C/D) |
| **Audit Trail** | Catatan kronologis seluruh perubahan data beserta pelakunya |
| **RBAC** | Role-Based Access Control — kontrol akses berdasarkan peran |

---

**Status dokumen:** Draft untuk review klien. Perubahan atas scope, rumus perhitungan, atau kebijakan bobot/capping harus melalui persetujuan tertulis sebelum pengembangan dimulai.
