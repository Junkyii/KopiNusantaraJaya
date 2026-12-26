# KPIsys — Kopi Nusantara Jaya

Sistem penilaian kinerja karyawan berbasis KPI sesuai `PRD.md`.

## Stack

- `server/` — Laravel 12 REST API (Sanctum token auth, RBAC, mesin skor KPI, audit log)
- `web/` — Next.js 14 (TypeScript + Tailwind), UI Bahasa Indonesia
- MySQL — database `kpisy`

## Persiapan

1. MySQL jalan (XAMPP: jalankan MySQL).
2. Buat database:

   ```powershell
   C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS kpisy CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
   ```

3. Backend:

   ```powershell
   cd "D:\Kopi Nusantara Jaya\server"
   copy .env.example .env
   ```

   Edit `server\.env`:

   ```env
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_DATABASE=kpisy
   DB_USERNAME=root
   DB_PASSWORD=
   ```

4. Install & setup backend:

   ```powershell
   cd "D:\Kopi Nusantara Jaya\server"
   composer install
   php artisan key:generate
   php artisan migrate:fresh --seed
   ```

5. Frontend:

   ```powershell
   cd "D:\Kopi Nusantara Jaya\web"
   npm install
   ```

## Jalankan

Terminal 1 (API, port 8000):

```powershell
cd "D:\Kopi Nusantara Jaya\server"
php artisan serve --host=127.0.0.1 --port=8000
```

Terminal 2 (UI, port 3000):

```powershell
cd "D:\Kopi Nusantara Jaya\web"
npm run dev
```

Buka `http://localhost:3000/login`.

## Akun demo

Semua password: `password123`

| Peran     | Email             |
|---|---|
| Manager   | `dimas@knj.local` |
| Karyawan  | `aditya.pratama@knj.local` |
| Karyawan  | `sari.wulandari@knj.local` |

## Halaman

- `/login` — masuk (token disimpan di browser)
- `/` — dashboard (ringkasan tim / KPI pribadi, distribusi grade)
- `/kpi-saya` — input realisasi karyawan + skor sementara
- `/tim` — review bawahan untuk manager
- `/periode` — daftar & siklus penilaian
- `/library` — master indikator KPI
- `/laporan` — rekap skor + peringkat
- `/audit` — audit trail

## Endpoint API

Base: `http://localhost:8000/api`

| Method | Path | Keterangan |
|---|---|---|
| POST | `/auth/login` | Login, return `token` |
| GET  | `/auth/me` | Profil user (Bearer token) |
| GET  | `/dashboard` | Widget dashboard per role |
| CRUD | `/periods` | Periode penilaian |
| CRUD | `/departments` | Divisi |
| CRUD | `/employees` | Karyawan + akun user |
| CRUD | `/kpis` | Library indikator |
| CRUD | `/assignments` | Target & realisasi KPI |
| GET  | `/reports/rekap` | Rekap skor + grade + peringkat |
| GET  | `/audits` | Audit log |

Semua endpoint selain `/auth/login` butuh header:

```text
Authorization: Bearer <token>
```

## Logika skor

Sesuai PRD:

- `MAXIMIZE`: `actual / target * 100`
- `MINIMIZE`: `target / actual * 100` (actual = 0 → capaian maksimum)
- Capping: `min(raw, capping_percent)` — default 120
- Skor per KPI: `capped * weight / 100`
- Total: `Σ score`
- Grade: A ≥ 90, B 75–89.99, C 60–74.99, D < 60
