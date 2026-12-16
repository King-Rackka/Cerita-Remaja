# Cerita Remaja

Visual novel berbasis web bertema kehidupan sekolah. Kamu berperan sebagai **Sandhi**, murid pindahan di
**SMK Harapan Bangsa**, dan pilihanmu menentukan jalan ceritanya.

> Status: **v0.2.0** — Chapter 1 sedang ditulis (Episode 1–6 playable, Episode 7 masih placeholder).

## Fitur

| | |
|---|---|
| 🎵 **Audio** | Musik latar per episode (crossfade) + efek suara per adegan, volume terpisah, bisu |
| 📖 **Kontrol baca** | Skip (teks yang sudah dibaca), Auto-play, Riwayat dialog (backlog), kecepatan teks, ukuran teks |
| 💾 **Save** | Autosave tiap baris, 3 slot manual, "Lanjutkan" tepat di baris terakhir |
| 👤 **Akun** | Main sebagai tamu, daftar/login email, login Google. Login → progress & save **ikut ke perangkat lain** |
| 🔀 **Cerita bercabang** | Pilihan, flag, scene, rute — semua lewat JSON |
| 🛠 **Alat penulis** | Validator cerita, format JSON terdokumentasi, CI |

## Menjalankan (lokal)

Untuk menguji episode dan kondisi hubungan melalui alat pengembangan, lihat [Mode pengembangan](docs/DEVELOPMENT_MODE.md). Mode ini nonaktif secara default.

Butuh **PHP 8+** dengan ekstensi `pdo_sqlite` (sudah aktif di Laragon/XAMPP). Node.js hanya untuk validator (opsional).

### Opsi A — Laragon / XAMPP (Apache)
1. Taruh folder proyek di `C:\laragon\www\...` (mis. `C:\laragon\www\Projek\Proses\Game_Cerita_Remaja`).
2. Start Apache di Laragon, buka `http://localhost/Projek/Proses/Game_Cerita_Remaja/`.
3. `.htaccess` sudah memblokir `database/`, `docs/`, `tools/` — pastikan `mod_rewrite` aktif (default di Laragon).

### Opsi B — server bawaan PHP
```bash
npm start            # = php -S localhost:8000 router.php
# lalu buka http://localhost:8000
```
> Gunakan `router.php` (bukan `php -S` polos): server bawaan PHP tidak membaca `.htaccess`, sehingga tanpa router file database bisa diunduh lewat URL.

Database SQLite (`database/game.db`) dan semua tabel dibuat **otomatis** saat API pertama dipanggil.
Pastikan folder `database/` bisa ditulis oleh PHP.

## Kontrol

| Aksi | Input |
|---|---|
| Lanjut / selesaikan teks | Klik, ketuk, `Spasi`, `Enter` |
| Pilih jawaban | Klik, atau tombol `1`–`9` |
| Menu jeda (simpan/muat/log/pengaturan) | `Esc` atau tombol Menu |
| Auto-play | `A` |
| Skip | `S` (nyala/mati) atau **tahan** `Ctrl` |
| Riwayat dialog | `L` |

Skip berhenti sendiri di teks yang belum pernah dibaca dan di setiap pilihan
(ubah di Pengaturan → *Skip juga teks yang belum dibaca*).

## Struktur folder

```
index.html            Menu utama (login, lanjutkan, muat, pilih episode)
play.html             Pemutar cerita
router.php            Router untuk `php -S` (memblokir berkas internal)
.htaccess             Pengaman untuk Apache
api/                  Backend PHP (auth-email, auth-google, me, logout,
                      get-progress, save-progress, client-config, config)
data/
  chapters.json       Daftar episode untuk menu
  chapter1/epsd*.json Isi cerita per episode
database/             SQLite (dibuat otomatis; TIDAK di-commit)
src/
  css/                theme.css (warna & font) · game.css (pemutar) · ui.css (menu, modal, HUD)
  js/                 engine · audio · save · auth · settings · ui · menu
  audio/              bgm/*.mp3 · sfx/*.mp3
  images/             background/ · characters/
tools/                validate-story.js · audio/gen_audio.py
docs/                 PRD · DESIGN · GIT_WORKFLOW · STORY_FORMAT · ASSETS
```

## Menambah episode

1. Buat `data/chapter1/epsd8.json` (format: [`docs/STORY_FORMAT.md`](docs/STORY_FORMAT.md)).
2. Daftarkan di `data/chapters.json`.
3. Pilih musik dengan field `"bgm"`, efek suara dengan `"sfx"` di baris dialog.
4. `npm run validate` — pastikan tidak ada **ERROR**.
5. Mainkan dari menu untuk mengecek alurnya.

Tidak perlu mengubah engine maupun `index.html`.

## Konfigurasi

| Variabel lingkungan | Fungsi | Default |
|---|---|---|
| `GOOGLE_CLIENT_ID` | Client ID OAuth Google | ID yang tertanam di `api/config.php` |
| `VN_DB_PATH` | Lokasi file SQLite | `database/game.db` |

**Login Google:** di [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → OAuth client (Web) →
*Authorized JavaScript origins* harus memuat **setiap alamat** tempat game dibuka
(mis. `http://localhost`, `http://localhost:8000`, `https://domainmu.com`). Client ID bersifat publik, bukan rahasia.

## Akun, keamanan & sinkronisasi (ringkas)

- Tamu: semua di `localStorage` perangkat ini. Login: data digabung (**merge**) dengan server — progress dua perangkat tidak saling menimpa.
- Keluar akun membersihkan data lokal (aman untuk perangkat bersama).
- Hash password (`password_hash`), pembatas percobaan login, cookie sesi `HttpOnly`/`SameSite`, endpoint tulis hanya POST+JSON,
  token Google diverifikasi (`aud`, `iss`, `exp`, `email_verified`), `database/` terblokir.
- **Belum ada:** verifikasi email & lupa password (lihat roadmap di PRD). Wajib **HTTPS** bila dipublikasikan.

Detail: [`docs/PRD.md`](docs/PRD.md) §7.

## Validasi & pengujian

```bash
npm run validate     # cek JSON, aset, tujuan episode/scene, nama audio
npm run audio        # buat ulang audio placeholder (butuh python3, numpy, scipy, ffmpeg)
```
CI (GitHub Actions) menjalankan validator + lint PHP/JS di setiap push & Pull Request.

## Ganti tampilan

Semua warna & font ada di **`src/css/theme.css`**. Panduan lengkap: [`docs/DESIGN.md`](docs/DESIGN.md).

## Dokumen

| Dokumen | Isi |
|---|---|
| [`docs/PRD.md`](docs/PRD.md) | Tujuan, kebutuhan, keamanan, roadmap |
| [`docs/DESIGN.md`](docs/DESIGN.md) | Tema, token, tipografi, komponen, aksesibilitas, audio |
| [`docs/GIT_WORKFLOW.md`](docs/GIT_WORKFLOW.md) | Branch, commit, PR, rilis, pemecahan masalah Git |
| [`docs/STORY_FORMAT.md`](docs/STORY_FORMAT.md) | Format JSON cerita (untuk penulis) |
| [`docs/ASSETS.md`](docs/ASSETS.md) | Status & konvensi gambar/audio, cara mengecilkan |
| [`CHANGELOG.md`](CHANGELOG.md) | Riwayat perubahan |

## Catatan hosting

- Butuh hosting **PHP + SQLite** untuk fitur akun. GitHub Pages hanya statis: mode tamu tetap jalan, login/sinkron tidak.
- Aset gambar saat ini ±27 MB — kompres dulu ke WebP sebelum dipublikasikan ([`docs/ASSETS.md`](docs/ASSETS.md)).
- Audio bawaan adalah placeholder hasil sintesis; ganti dengan karya final bila siap.
