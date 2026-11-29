# Deploy ke Coolify

Aplikasi ini memakai SvelteKit `adapter-node`. Gunakan Dockerfile di root repository;
jangan deploy sebagai static site.

## 1. Buat resource aplikasi

1. Tambahkan repository Git sebagai **Application** di Coolify.
2. Pilih branch yang akan di-deploy.
3. Pilih build pack **Dockerfile**.
4. Gunakan `/Dockerfile` sebagai Dockerfile dan `/` sebagai build context.
5. Tambahkan domain aplikasi dan target port container `3000`.
6. Biarkan start command kosong agar image menjalankan `node build/index.js`.

Image menetapkan `HOST=0.0.0.0`, `PORT=3000`, dan `NODE_ENV=production`, serta
memiliki health check di `/robots.txt`.

## 2. Atur environment variables

Tambahkan variabel berikut di bagian Environment Variables Coolify. Jangan memasukkan
nilai rahasia ke repository atau Dockerfile.

| Variable       | Nilai                                                                  |
| -------------- | ---------------------------------------------------------------------- |
| `DATABASE_URL` | URL PostgreSQL yang dapat dijangkau dari container                     |
| `AUTH_SECRET`  | Secret acak minimal 32 karakter; buat dengan `openssl rand -base64 32` |
| `ORIGIN`       | URL publik lengkap, misalnya `https://sekolah.example.id`              |
| `UPLOAD_DIR`   | `/app/uploads`                                                         |

`NODE_ENV`, `HOST`, dan `PORT` sudah ditetapkan oleh Dockerfile. Jika menggunakan
storage S3-compatible seperti R2, isi semuanya berikut ini; konfigurasi parsial
akan membuat aplikasi gagal saat startup:

- `S3_ENDPOINT`
- `S3_BUCKET`
- `S3_ACCESS_KEY_ID`
- `S3_SECRET_ACCESS_KEY`

`S3_REGION` opsional (default `auto`), begitu juga `S3_PUBLIC_URL` dan
`S3_KEY_PREFIX` (opsional, misalnya `uploads` jika objek disimpan di folder
`uploads/` dalam bucket). Atur `S3_FORCE_PATH_STYLE=true` hanya jika provider
storage Anda memerlukannya. Bila tidak mengaktifkan S3, aplikasi menyimpan
upload di disk lokal.

Pastikan hostname PostgreSQL dapat dijangkau dari container. `localhost` menunjuk
ke container aplikasi sendiri, bukan ke database di host atau resource Coolify lain.

## 3. Persistensikan file upload lokal

Jika tidak memakai S3, tambahkan Persistent Storage di Coolify dengan mount path
`/app/uploads` agar file tetap ada setelah redeploy atau container dibuat ulang.
Pastikan direktori host dapat ditulis oleh user container `node` (UID 1000).

Dengan S3, upload baru disimpan di bucket. Volume lokal tetap dapat dipasang bila
masih ada file lama yang harus dibaca sebagai fallback.

## 4. Jalankan migrasi database

Setelah image berhasil dibangun dan environment variables terpasang, buka terminal
container aplikasi di Coolify dan jalankan satu kali sebelum menerima trafik:

```sh
./node_modules/.bin/drizzle-kit migrate
```

Ulangi migrasi ini setelah deploy yang membawa migrasi Drizzle baru. Jangan
mengganti perintah ini dengan `drizzle-kit push` untuk database production.

## 5. Deploy dan verifikasi

Deploy aplikasi dari Coolify, lalu pastikan health check lulus dan domain dapat
diakses melalui HTTPS. Periksa application logs jika container gagal start; pesan
validasi environment menyebut nama variable yang belum lengkap atau tidak valid,
tanpa mencetak nilainya.
