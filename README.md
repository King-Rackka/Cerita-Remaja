# Cerita Remaja — Versi Rombak Total

Struktur baru: **HTML/JS murni (bukan PHP render tiap episode) + JSON buat
cerita + PHP sebagai API kecil buat akun & progress + SQLite database.**
Semua sudah responsive di HP, tablet, dan desktop.

## Cara jalanin

Karena ada bagian API (login), butuh server PHP + serve file statis.
Paling gampang pakai built-in server PHP:

```bash
php -S localhost:8000
```

Lalu buka `http://localhost:8000` di browser.

Kalau cuma mau coba-coba cerita **tanpa** fitur login (main sebagai tamu),
sebenarnya bisa juga langsung dibuka pakai server statis apa aja (live
server VSCode, dsb) — tombol "Lewati, main tanpa akun" tetap jalan karena
progress-nya cuma dari `localStorage`, gak butuh PHP.

## Struktur folder

```
index.html          ← Menu utama: login/daftar/Google, pilih episode
play.html            ← Pemutar generic, baca ?chapter=&episode= dari URL

src/
  css/
    input.css         ← Source style (edit ini)
    output.css         ← Hasil compile (jangan edit manual)
  js/
    engine.js          ← Render dialog/karakter/pilihan dari JSON
    save.js            ← Simpan progress (localStorage + sync ke API kalau login)
    auth.js             ← Login/daftar email & Google, cek sesi
  images/
    background/, characters/   ← Aset asli, tidak diubah

data/
  chapter1/
    epsd1.json ... epsd6.json, epsd3a.json, epsd3b.json
                        ← INI YANG DIEDIT BUAT NULIS/UBAH CERITA

api/                   ← Backend kecil (PHP + SQLite)
  config.php            ← Koneksi DB, auto-bikin tabel
  auth-email.php        ← Daftar & login manual (email+password)
  auth-google.php       ← Login via Google (auto-link ke email yang sama)
  me.php                ← Cek sesi user yang lagi login
  logout.php
  save-progress.php     ← Simpan progress ke database (kalau login)
  get-progress.php

database/
  game.db               ← File SQLite (dibuat otomatis saat pertama diakses)

docs/
  ASET_HILANG.md         ← Catatan 1 aset lama yang belum ada dari awal
```

## Format JSON cerita

**Episode linear sederhana** (contoh: episode 1, 2):
```json
{
  "title": "Chapter 1",
  "subtitle": "Episode 1",
  "background": "/src/images/background/xxx.png",
  "next": "epsd_2",
  "dialogs": [
    { "text": "Teks dialog..." },
    { "text": "Sandhi ngomong...", "speaker": "Sandhi",
      "character": { "src": "/src/images/characters/Sandhi/xxx.png", "position": "left" } }
  ]
}
```

**Episode dengan percabangan pilihan** (contoh: episode 5, 6):
```json
{
  "background": "...",
  "start": "initial",
  "scenes": {
    "initial": [
      { "text": "...", "choices": [
          { "label": "Opsi A", "next": "__scene:choiceA" },
          { "label": "Opsi B", "next": "__scene:choiceB" }
      ]}
    ],
    "choiceA": [ ... ],
    "choiceB": [ ... ]
  },
  "next": "epsd_6"
}
```

Pakai `"next": "__scene:namaScene"` untuk pindah ke scene lain **di dalam
episode yang sama** (percabangan cerita), atau `"next": "epsd_3a"` untuk
pindah ke **file episode lain**.

## Nambah episode / chapter baru

1. Bikin file JSON baru, misal `data/chapter1/epsd7.json`.
2. Tambahkan tombolnya di `index.html` bagian `chapter-grid`.
3. Selesai — tidak perlu sentuh `engine.js` atau `play.html` sama sekali.

Untuk chapter baru, tinggal bikin folder `data/chapter2/` dan isi JSON
dengan pola yang sama.

## Login: Email vs Google

Sistem akun mendukung dua cara masuk **dan otomatis nyambungin ke akun
yang sama kalau emailnya cocok** (lihat `api/auth-google.php` dan
`api/auth-email.php` — sudah ada penjelasan detail logikanya di komentar
kode).

**Sebelum Google Login bisa jalan**, kamu perlu:
1. Bikin project di https://console.cloud.google.com
2. Aktifkan OAuth Client ID (tipe Web Application)
3. Ganti `GANTI_DENGAN_CLIENT_ID_GOOGLE_KAMU...` di **2 tempat**:
   - `index.html` (bagian script Google Sign-In)
   - `api/auth-google.php` (konstanta `GOOGLE_CLIENT_ID`)

Sebelum itu diisi, tombol Google Login akan muncul tapi gagal saat
diklik — bagian email/password dan mode "main tanpa akun" tetap berfungsi
normal.

## Database

Cuma nyimpen data akun & progress, BUKAN cerita:
- `users` — akun (email, nama, google_id, password_hash)
- `progress` — episode terakhir + daftar episode yang sudah selesai
- `choices` — riwayat pilihan (opsional, bisa dipakai nanti buat fitur statistik)

File `database/game.db` otomatis dibuat pertama kali API diakses. Aman
untuk di-backup dengan cara copy file itu saja.

## Troubleshooting

**Tombol Daftar/Masuk diam saja, nggak ada reaksi:**
Kemungkinan besar extension `pdo_sqlite` di PHP kamu belum aktif (di XAMPP,
default-nya nonaktif). Cara aktifin:
1. Buka file `php.ini` (di XAMPP: `xampp/php/php.ini`)
2. Cari baris `;extension=pdo_sqlite` dan `;extension=sqlite3`
3. Hapus tanda titik-koma `;` di depan keduanya (uncomment)
4. Restart Apache/PHP
5. Coba lagi. Kalau masih gagal, buka Console browser (F12 → tab Console)
   buat lihat pesan error detailnya.

**Background/karakter nggak muncul, tapi teks dialog jalan normal:**
Pastikan kamu pakai versi project ini (path aset di file JSON sudah
relatif, bukan absolut) — versi sebelumnya sempat pakai path yang diawali
`/` yang bikin gambar dicari dari root domain, bukan dari folder project.



Semua dialog di file JSON adalah **teks asli** dari project sebelumnya
(diambil langsung dari kode lama, bukan ditulis ulang/dummy), termasuk
percabangan cewek/cowok di episode 3, dan 3 pilihan respons + jalur SP-1
di episode 5, serta 2 rute Zafira di episode 6. Satu catatan aset yang
belum lengkap dari project asli ada di `docs/ASET_HILANG.md`.
