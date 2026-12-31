# Panduan Deploy Monefy (Vercel + Supabase)

Aplikasi ini sudah disiapkan untuk berjalan di **Vercel Container Runtime** (`Dockerfile` + **FrankenPHP / Caddy** + **PHP 8.5**, region `dub1` Dublin / `eu-west-1`) dengan database **Supabase PostgreSQL** (project **Monefy**, ref `spfcyblbnjwvbgetaqlj`, region `eu-west-1`).

Arsitektur ini dipilih karena:
- Didukung resmi oleh Vercel di semua paket (termasuk **Hobby** gratis).
- `vp build` (Vite+ & `@laravel/vite-plugin-wayfinder`) membutuhkan PHP 8.5 + Composer `vendor/` saat build, yang tersedia langsung di dalam multi-stage Docker build tanpa perlu meng-commit file hasil generate.
- Semua path tulis runtime (cache, view, storage, log, data Caddy) diarahkan ke `/tmp` atau `stderr`, sesuai filesystem container Vercel yang read-only.

---

## 1. Status Database Supabase

Project Supabase **Monefy** sudah aktif dan schema Laravel sudah diterapkan:
- **Project Ref:** `spfcyblbnjwvbgetaqlj`
- **Region:** `eu-west-1` (Ireland) — cocok dengan region Vercel `dub1` di `vercel.json` agar latensi database minimal.
- **Database Engine:** PostgreSQL 17.12
- **Tabel & RLS:** 16 tabel Laravel (`users`, `sessions`, `accounts`, `categories`, `transactions`, `budgets`, `saving_goals`, `debts`, `motor_items`, `cache`, `jobs`, `migrations`, dll.) sudah dibuat dan **Row Level Security (RLS)** diaktifkan tanpa policy publik serta akses `anon`/`authenticated` dicabut agar tidak terekspos lewat Supabase Data API. Laravel tetap bisa membaca/menulis penuh melalui role `postgres`.

Untuk mengambil kredensial koneksi:
1. Buka project **Monefy** (`spfcyblbnjwvbgetaqlj`) di [Supabase Dashboard](https://supabase.com/dashboard).
2. Klik tombol **Connect** di bagian atas.
3. Pilih **Transaction pooler (port `6543`)** untuk Vercel (kompatibel IPv4 — Vercel tidak memakai IPv6 secara default). **Salin hostname persis** dari dialog Connect karena prefix cluster (`aws-0` / `aws-1`) tidak bisa ditebak dari region saja.
4. Untuk menjalankan `artisan` migrasi baru/seed dari lokal, pilih **Session pooler (port `5432`)** (juga kompatibel IPv4).

---

## 2. Migrasi & Seed (Opsional)

Semua 10 migrasi yang ada sudah diterapkan dan tercatat di tabel `migrations` (`batch = 1`). Untuk migrasi **baru** di masa depan atau jika ingin menjalankan `db:seed` dari lokal (gunakan host **Session pooler port `5432`** dari dialog Connect):

```powershell
# PowerShell: set env sementara hanya untuk sesi terminal ini
$env:DB_CONNECTION="pgsql"
$env:DB_HOST="HOST_SESSION_POOLER_DARI_DASHBOARD"
$env:DB_PORT="5432"
$env:DB_DATABASE="postgres"
$env:DB_USERNAME="postgres.spfcyblbnjwvbgetaqlj"
$env:DB_PASSWORD="PASSWORD_DB_SUPABASE"
$env:DB_SSLMODE="require"
$env:DB_PGSQL_EMULATE_PREPARES="false"

php artisan migrate --force
```

> Catatan: `DatabaseSeeder` membaca password dari environment variable `SEED_ERLAN_PASSWORD` dan `SEED_INDY_PASSWORD` (tidak lagi di-hardcode di repository). Jika ingin menjalankan `php artisan db:seed --force`, set kedua variabel tersebut terlebih dahulu di sesi terminal lokal.

> Peringatan keamanan: Jika repository GitHub bersifat **public**, pastikan tidak pernah menyimpan password asli di kode/commit. Commit lama (`c8c7bd5`) sebelumnya sempat memuat password di `DatabaseSeeder.php` — sangat disarankan mengganti password tersebut atau mengubah repository menjadi private / membersihkan riwayat Git.

Atau gunakan satu `DB_URL` jika lebih praktis (URL-encode karakter khusus pada password):

```powershell
$env:DB_CONNECTION="pgsql"
$env:DB_URL="postgresql://postgres.spfcyblbnjwvbgetaqlj:PASSWORD_DB_SUPABASE@HOST_SESSION_POOLER_DARI_DASHBOARD:5432/postgres?sslmode=require"
$env:DB_SSLMODE="require"
$env:DB_PGSQL_EMULATE_PREPARES="false"

php artisan migrate --force
```

---

## 3. Generate `APP_KEY` untuk Production

Jalankan:

```powershell
php artisan key:generate --show
```

Salin output `base64:...` tersebut untuk dimasukkan ke Environment Variables Vercel. Jangan menyimpan `APP_KEY` atau password database di Git.

---

## 4. Deploy ke Vercel

### Opsi A: Lewat Dashboard Vercel (GitHub Integration — Direkomendasikan)

1. Commit dan push semua perubahan setup ke repository GitHub (`origin`).
2. Buka [Vercel Dashboard](https://vercel.com/new) dan import repository `monefy`.
3. Vercel akan membaca `vercel.json` (`"framework": "container"`) dan otomatis mem-build `Dockerfile`.
4. Sebelum/sesudah deploy pertama, buka **Project Settings → Environment Variables** dan tambahkan variabel berikut untuk environment **Production** (rujuk [.env.production.example](.env.production.example)):

| Variabel | Nilai |
| --- | --- |
| `APP_NAME` | `Monefy` |
| `APP_ENV` | `production` |
| `APP_KEY` | hasil `php artisan key:generate --show` |
| `APP_DEBUG` | `false` |
| `APP_URL` | `https://nama-project-kamu.vercel.app` (sesuaikan domain aktual) |
| `APP_LOCALE` | `id` |
| `APP_TIMEZONE` | `Asia/Jakarta` |
| `LOG_CHANNEL` | `stderr` |
| `DB_CONNECTION` | `pgsql` |
| `DB_HOST` | hostname persis **Transaction pooler** dari Supabase Connect dialog |
| `DB_PORT` | `6543` |
| `DB_DATABASE` | `postgres` |
| `DB_USERNAME` | `postgres.spfcyblbnjwvbgetaqlj` |
| `DB_PASSWORD` | password database Supabase |
| `DB_SSLMODE` | `require` |
| `DB_PGSQL_EMULATE_PREPARES` | `true` *(wajib `true` untuk port `6543`)* |
| `SESSION_DRIVER` | `database` |
| `SESSION_SECURE_COOKIE` | `true` |
| `SESSION_SAME_SITE` | `lax` |
| `CACHE_STORE` | `database` |
| `QUEUE_CONNECTION` | `sync` |
| `INERTIA_SSR_ENABLED` | `false` |
| `VITE_APP_NAME` | `Monefy` |

5. Klik **Deploy** (atau **Redeploy** setelah mengisi Environment Variables).

### Opsi B: Lewat Vercel CLI

```powershell
vercel login
vercel link
# Tambahkan env variables lewat dashboard Vercel atau `vercel env add <NAMA> production`
vercel --prod
```

---

## 5. Verifikasi Pasca-Deploy

1. Buka `https://<domain-vercel>/up` — harus mengembalikan status `200 OK`.
2. Buka `https://<domain-vercel>/login` — pastikan CSS, font, dan script Vite dimuat tanpa error mixed-content (`http://`).
3. Uji login, buat transaksi baru, dan uji fitur pencarian (sudah memakai `whereLike` sehingga tetap case-insensitive di PostgreSQL).
4. Jika terjadi error `500`, cek **Vercel Dashboard → Deployments → Logs** (semua log Laravel & PHP dikirim ke `stderr`).

---

## Catatan Penting

- **Prepared Statements (Supabase Pooler):** Port `6543` (Transaction Pooler) wajib memakai `DB_PGSQL_EMULATE_PREPARES=true` agar tidak muncul error `prepared statement already exists`.
- **File Upload & Queue:** Filesystem Vercel bersifat sementara/read-only (kecuali `/tmp`). Saat ini aplikasi belum menggunakan upload file lokal. Jika nanti menambahkan fitur upload (`attachment_path`), gunakan object storage eksternal seperti **Supabase Storage** atau **S3**. Queue diset ke `sync` karena tidak ada daemon `queue:work` di Vercel.
- **Database Migrations:** Setiap ada migration baru di masa depan, jalankan `php artisan migrate --force` dari lokal ke Session Pooler (`5432`) atau melalui CI/CD.
