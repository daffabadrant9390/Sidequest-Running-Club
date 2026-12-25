# Setup Cloudflare R2 (2 bucket)

Panduan ini untuk menyiapkan penyimpanan gambar dan video Sidequest. Jangan pernah menempelkan Access Key atau Secret Key ke chat, tiket, dokumen, atau commit. Isi langsung di `backend/.env.local` dan di dashboard Vercel.

## Kenapa 2 bucket

Akses publik di R2 berlaku per bucket, bukan per folder. Jadi file yang boleh dilihat pengunjung dipisah dari file asli upload admin (yang bisa membawa data lokasi GPS).

| | Bucket publik | Bucket originals |
|---|---|---|
| Nama | `sidequest-running-club-prd` | `sidequest-running-club-originals-prd` |
| Isi | Foto hasil olahan (WebP, maksimal 2400 px, tanpa EXIF dan GPS, plus versi kecil 480, 960 dan 1600 px) dan video | Foto asli sebelum diproses |
| Akses publik | Ya, lewat alamat `r2.dev` (sementara, belum ada domain sendiri) | Tidak, tetap privat |
| `r2.dev` | Aktif | Mati |
| CORS | Perlu (video diunggah langsung ke bucket ini) | Perlu (foto diunggah langsung ke bucket ini) |

Catatan tentang video: MP4 dan MOV sementara diunggah langsung ke bucket publik dan disimpan apa adanya, karena pemrosesan video (ffmpeg) belum dibuat. MOV dari iPhone kadang memakai HEVC dan tidak bisa diputar di Chrome atau Firefox. Konversi ke H.264 MP4 akan dikerjakan nanti oleh worker di VPS.

Catatan tentang `r2.dev`: alamat ini cocok untuk tahap awal. Kalau nanti kamu punya domain, pasang **Custom Domain** di bucket publik (misalnya `media.<domain kamu>`), ganti `R2_PUBLIC_URL` dan `NEXT_PUBLIC_R2_PUBLIC_URL`, lalu matikan `r2.dev`. Bucket originals tidak pernah boleh punya alamat publik.

## Langkah 0: Domain (dilewati untuk sekarang)

Sidequest belum memakai domain sendiri. Website memakai alamat gratis dari Vercel, dan file publik memakai alamat `r2.dev`. Langkah ini hanya perlu kalau nanti kamu mau alamat `media.<domain kamu>`:

1. Di Cloudflare pilih **Add a site**, masukkan domain, pilih paket Free.
2. Ganti nameserver di tempat kamu membeli domain dengan dua nameserver dari Cloudflare.
3. Tunggu status domain **Active**.

## Langkah 1: Bucket publik (sudah dibuat)

1. R2, pilih `sidequest-running-club-prd`, tab **Settings**.
2. Di **Public Development URL** pilih **Enable**, ketik `allow`, konfirmasi.
3. Salin alamat yang muncul (bentuknya `https://pub-<kode>.r2.dev`). Itu nilai `R2_PUBLIC_URL`.

## Langkah 2: Bucket originals (buat baru)

1. R2, **Create bucket**.
2. Nama `sidequest-running-club-originals-prd`, location hint Asia-Pacific kalau ada.
3. Di **Settings**: **Public Development URL** Disabled, **Custom Domains** kosong. Jangan pernah menambah domain di bucket ini.

## Langkah 3: Alamat publik untuk bucket publik

Untuk sekarang alamat publik adalah alamat `r2.dev` dari langkah 1, jadi tidak ada yang perlu dibuat di sini. Kalau nanti kamu punya domain:

1. Bucket `sidequest-running-club-prd`, **Settings**, **Custom Domains**, **Add**.
2. Isi `media.<domain kamu>`, lanjut sampai **Connect Domain**.
3. Tunggu status **Active**, ganti `R2_PUBLIC_URL` dan `NEXT_PUBLIC_R2_PUBLIC_URL` ke alamat itu, lalu matikan `r2.dev`.

## Langkah 4: API token

1. Halaman R2, **Account Details**, **Manage** di samping API Tokens, lalu **Create Account API token**.
2. Nama `sidequest-website`.
3. Permission **Object Read & Write**.
4. Pilih **Apply to specific buckets only**, centang **kedua bucket**.
5. **Create API Token**. Salin Access Key ID dan Secret Access Key saat itu juga (secret hanya tampil sekali). Simpan di password manager.
6. Catat **Account ID** dari halaman R2.

## Langkah 5: CORS di kedua bucket

Untuk tiap bucket: **Settings**, **CORS Policy**, **Add CORS policy**, tab **JSON**, tempel, **Save**.

```json
[
  {
    "AllowedOrigins": ["https://<alamat-vercel-frontend-kamu>", "http://localhost:3000"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["content-type"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

- Origin tanpa garis miring di akhir dan tanpa path.
- Isi alamat **frontend** (tempat admin membuka dashboard, yaitu alamat Vercel dari proyek frontend), bukan alamat API. Browser admin yang mengunggah langsung ke R2, jadi origin-nya adalah alamat frontend.
- Pasang kebijakan yang sama di **kedua bucket**. Foto diunggah ke bucket originals dan video ke bucket publik.
- Jangan pakai `*` di AllowedHeaders.
- Hapus `http://localhost:3000` kalau development sudah selesai.

## Langkah 6: Lifecycle rule

Di bucket originals dan bucket publik: **Settings**, **Object Lifecycle Rules**, **Add rule**, hapus multipart upload yang tidak selesai setelah 1 hari.

## Langkah 7: Cek izin

1. Upload gambar kecil ke bucket publik, buka `<R2_PUBLIC_URL>/<nama-file>`. Harus terbuka.
2. Upload gambar kecil ke bucket originals. Tidak punya alamat publik, jadi tidak bisa dibuka dari luar.
3. Hapus kedua file uji.

## Nilai untuk `backend/.env.local`

| Variabel | Isi |
|---|---|
| `R2_ACCOUNT_ID` | Account ID dari halaman R2 |
| `R2_ACCESS_KEY_ID` | Access Key ID dari langkah 4 |
| `R2_SECRET_ACCESS_KEY` | Secret Access Key dari langkah 4 |
| `R2_BUCKET_PUBLIC` | `sidequest-running-club-prd` |
| `R2_BUCKET_ORIGINALS` | `sidequest-running-club-originals-prd` |
| `R2_PUBLIC_URL` | Alamat `r2.dev` dari langkah 1 (atau `https://media.<domain kamu>` kalau sudah punya domain) |

Alamat `r2.dev` tidak bisa dibuka dari semua jaringan (DNS sebagian ISP gagal menjangkaunya). Selama belum ada domain sendiri, pengunjung memuat gambar dan video lewat alamat website sendiri:

1. Backend, `R2_PUBLIC_URL`: alamat frontend ditambah `/media`, misalnya `https://sidequest-running-club.vercel.app/media`.
2. Frontend, `MEDIA_ORIGIN_URL`: alamat `r2.dev` dari langkah 1 (tanpa garis miring di akhir). Frontend meneruskan `/media/*` ke alamat ini.
3. Deploy ulang kedua project. Kalau nanti punya domain, cukup ganti `R2_PUBLIC_URL` ke `https://media.<domain kamu>` dan hapus `MEDIA_ORIGIN_URL`.

Saat development lokal, `R2_PUBLIC_URL` boleh tetap alamat `r2.dev`.

Kalau secret pernah terkirim ke tempat yang salah, hapus token di Cloudflare dan buat yang baru.

## Struktur folder di dalam bucket

Aplikasi sendiri yang menentukan folder, jadi kamu tidak perlu membuat folder manual di Cloudflare. Kedua bucket memakai folder yang sama, jadi isi bucket originals mencerminkan bucket publik.

| Isi | Folder | Contoh |
|---|---|---|
| Banner run | `runs/<tanggal run>/banner/` | `runs/2026-12-27/banner/<id>.webp` |
| Peta titik kumpul dan rute | `runs/<tanggal run>/maps/` | `runs/2026-12-27/maps/<id>.webp` |
| Hero slide (gambar atau video) | `hero/<tahun-bulan>/` | `hero/2026-12/<id>.webp` |
| Galeri (foto atau video) | `gallery/<tahun-bulan>/` | `gallery/2026-12/<id>.mp4` |

- Tanggal run memakai format `YYYY-MM-DD`, sesuai tanggal event berlangsung. Admin harus memilih tanggal run dulu sebelum mengunggah gambar run.
- Kalau tanggal run diubah setelah gambar diunggah, file tetap di folder lama. Database menyimpan path lengkap tiap file, jadi tidak ada yang rusak.
- Folder bulan memakai zona waktu Jakarta.
- Nama file selalu id acak ditambah ekstensi, bukan nama file asli dari admin.
- File yang diunggah sebelum perubahan ini tetap di folder lama (`images/`, `originals/`, `videos/`) dan tetap berfungsi.

## Versi kecil foto

Setiap foto yang diunggah disimpan dalam beberapa ukuran supaya layar kecil memuat file yang lebih ringan. Aplikasi menulisnya di bucket publik, di folder yang sama dengan fotonya, dengan nama yang mengikuti pola:

| File | Isi |
|---|---|
| `<id>.webp` | Versi penuh, maksimal 2400 px pada sisi terpanjang |
| `<id>-480w.webp`, `<id>-960w.webp`, `<id>-1600w.webp` | Versi lebih kecil, hanya dibuat kalau lebih sempit dari foto aslinya |

- Tidak ada kolom database untuk versi kecil. Aplikasi menghitung namanya dari nama file penuh.
- Menghapus foto dari dashboard juga menghapus semua versi kecilnya.
- Foto yang diunggah sebelum fitur ini belum punya versi kecil. Jalankan sekali `pnpm backfill:image-variants` di folder `backend/` (isi `backend/.env.local` dulu). Skrip ini membaca foto asli dari bucket originals, menulis versi kecil ke bucket publik, aman diulang, dan tidak menyentuh database.

