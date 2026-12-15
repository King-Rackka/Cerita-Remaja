# PRD — Cerita Remaja

| | |
|---|---|
| **Versi dokumen** | 0.2 |
| **Status produk** | Pengembangan aktif (alur cerita & scene masih ditulis) |
| **Pemilik** | King-Rackka |
| **Repo** | https://github.com/King-Rackka/Cerita-Remaja |

## 1. Ringkasan

**Cerita Remaja** adalah visual novel berbasis web (HTML/JS + PHP/SQLite) bertema kehidupan sekolah.
Pemain berperan sebagai **Sandhi**, murid pindahan di SMK Harapan Bangsa, dan membuat pilihan yang
memengaruhi hubungan dengan teman-teman barunya. Game dimainkan di browser (desktop & HP) tanpa instalasi.

## 2. Masalah & tujuan

**Masalah.** Visual novel berbahasa Indonesia dengan latar sekolah yang dekat dengan keseharian remaja
masih sedikit, dan kebanyakan harus diunduh/diinstal.

**Tujuan produk**
1. Pengalaman membaca yang nyaman: teks, suara, dan kontrol standar visual novel (skip, auto, backlog, save).
2. Cerita bercabang yang pilihannya terasa berdampak.
3. Bisa dimainkan sebagai tamu, dan **progress ikut ke perangkat lain** jika login.
4. Penulis cerita bisa menambah episode **hanya dengan mengedit JSON** (tanpa menyentuh engine).

**Bukan tujuan (saat ini):** multiplayer, monetisasi, editor cerita visual, aplikasi native.

## 3. Target pemain

| Persona | Kebutuhan |
|---|---|
| Remaja/mahasiswa (13–22 th), main di HP | Layar kecil nyaman, loading ringan, bisa berhenti kapan saja dan lanjut |
| Pembaca visual novel | Skip, auto, backlog, save slot, kecepatan teks |
| Penulis/pengembang (tim kecil) | Format cerita sederhana, validator, dokumentasi, alur Git jelas |

## 4. Lingkup

### 4.1 Sudah ada (v0.2)
- Engine: typewriter (klik = selesaikan teks), pilihan bercabang, flag & `condNext`, scene, ganti background di tengah episode.
- **Audio**: BGM per episode/dialog (crossfade, lanjut mulus antar episode), SFX per dialog, volume terpisah + bisu.
- **Kontrol baca**: Skip (hanya teks yang sudah dibaca, opsi semua), Auto-play, Backlog, 5 level kecepatan teks, ukuran teks.
- **Save**: autosave tiap baris, 3 slot manual, "Lanjutkan" tepat di baris terakhir.
- **Akun**: daftar/login email, login Google, mode tamu; tampilan menu berbeda untuk tamu vs login; sinkron progress & save ke server dengan merge.
- Keamanan akun (lihat §7), validator cerita, CI.

### 4.2 Belum ada / rencana
Lihat Roadmap (§9).

## 5. Kebutuhan fungsional

Prioritas: **P0** wajib, **P1** penting, **P2** bagus bila sempat.

### 5.1 Pemutar cerita
| ID | Kebutuhan | Prio | Status |
|---|---|---|---|
| FR-01 | Memutar episode dari `data/chapterX/epsdY.json` | P0 | ✅ |
| FR-02 | Teks diketik bertahap; klik/Spasi saat mengetik menampilkan teks penuh | P0 | ✅ |
| FR-03 | Pilihan memengaruhi jalur (scene/episode) dan menyimpan flag | P0 | ✅ |
| FR-04 | Enter/Spasi/klik **tidak** boleh melewati pilihan | P0 | ✅ |
| FR-05 | Ganti background per dialog dengan crossfade | P1 | ✅ |
| FR-06 | Episode rusak/kosong/tak ada menampilkan pesan + tombol kembali (tidak macet) | P0 | ✅ |
| FR-07 | Parameter URL divalidasi | P1 | ✅ |
| FR-08 | Pratinjau (preload) gambar baris berikutnya | P2 | ✅ |

### 5.2 Kontrol baca
| ID | Kebutuhan | Prio | Status |
|---|---|---|---|
| FR-10 | **Skip**: lompat cepat, berhenti di teks belum dibaca & saat pilihan; tahan Ctrl = skip sementara | P0 | ✅ |
| FR-11 | **Auto-play** dengan jeda sebanding panjang teks; berhenti saat pilihan/jeda | P0 | ✅ |
| FR-12 | **Backlog**: riwayat dialog + pilihan yang diambil | P0 | ✅ |
| FR-13 | Kecepatan teks (Lambat…Instan), kecepatan auto, ukuran teks | P0 | ✅ |
| FR-14 | Pintasan: Spasi/Enter maju, Esc menu, A auto, S skip, L backlog, 1–9 pilihan | P1 | ✅ |

### 5.3 Audio
| ID | Kebutuhan | Prio | Status |
|---|---|---|---|
| FR-20 | BGM per episode (`bgm`) dan per dialog; crossfade; loop | P0 | ✅ |
| FR-21 | SFX per dialog (`sfx`, satu atau beberapa) | P0 | ✅ |
| FR-22 | Volume utama/musik/efek + bisukan semua, tersimpan | P0 | ✅ |
| FR-23 | Tahan autoplay browser: layar "Ketuk untuk mulai" bila diblokir | P0 | ✅ |
| FR-24 | BGM sama berlanjut mulus saat pindah episode | P1 | ✅ |
| FR-25 | Musik & SFX final (pengganti placeholder sintesis) | P1 | ⏳ |

### 5.4 Save & progress
| ID | Kebutuhan | Prio | Status |
|---|---|---|---|
| FR-30 | Autosave tiap baris selesai dibaca | P0 | ✅ |
| FR-31 | 3 slot manual (simpan/timpa/hapus + konfirmasi) | P0 | ✅ |
| FR-32 | "Lanjutkan" di menu kembali ke baris terakhir (termasuk backlog & flag) | P0 | ✅ |
| FR-33 | Episode selesai ditandai ✓ di menu | P1 | ✅ |
| FR-34 | Muat game dari menu utama & menu jeda | P0 | ✅ |

### 5.5 Akun & sinkronisasi
| ID | Kebutuhan | Prio | Status |
|---|---|---|---|
| FR-40 | Mode tamu (tanpa akun), progress di perangkat | P0 | ✅ |
| FR-41 | Daftar & login email+password | P0 | ✅ |
| FR-42 | Login Google | P0 | ✅ |
| FR-43 | Tampilan **berbeda** saat login: kartu akun (avatar, nama, email, penyedia, status sinkron), tombol Sinkron & Keluar; tamu melihat banner ajakan masuk | P0 | ✅ |
| FR-44 | Sinkron progress+save+flag+teks-dibaca ke server; **merge** (bukan timpa) saat beda perangkat | P0 | ✅ |
| FR-45 | Progress tamu otomatis digabung ke akun saat daftar/login | P1 | ✅ |
| FR-46 | Keluar akun membersihkan data lokal (perangkat bersama) | P1 | ✅ |
| FR-47 | Verifikasi email, lupa password, ganti password/nama | P1 | ⏳ |

### 5.6 Konten & alat
| ID | Kebutuhan | Prio | Status |
|---|---|---|---|
| FR-50 | Daftar episode dibaca dari `data/chapters.json` | P0 | ✅ |
| FR-51 | `npm run validate` memeriksa JSON, aset, tujuan, scene, audio | P0 | ✅ |
| FR-52 | Format cerita terdokumentasi (`docs/STORY_FORMAT.md`) | P0 | ✅ |
| FR-53 | Alur & scene Chapter 1 selesai sampai ending bab | P0 | ⏳ (sedang ditulis) |

## 6. Kebutuhan non-fungsional

| Area | Target |
|---|---|
| Perangkat | Chrome/Edge/Firefox/Safari terbaru; layar 360 px s.d. desktop |
| Performa | Menu < 2 dtk pada 4G; aset gambar dimuat bertahap; **target sprite ≤ 300 KB** (saat ini 1,6–1,9 MB — lihat `docs/ASSETS.md`) |
| Aksesibilitas | Fokus terlihat, kontrol dapat dioperasikan dengan keyboard, `prefers-reduced-motion`, ukuran teks dapat diubah, kontras teks UI ≥ 4,5:1 (WCAG AA) |
| Ketahanan | Gagal sinkron tidak mengganggu permainan; dicoba lagi otomatis saat online |
| Pemeliharaan | Tanpa build step; warna/font hanya di `theme.css` |

## 7. Keamanan & privasi

- Kata sandi di-hash (`password_hash`); login dibatasi 5 gagal/10 menit per email (30 per IP).
- Sesi: cookie `HttpOnly`, `SameSite=Lax`, `Secure` di HTTPS, ID sesi diganti saat login.
- Semua endpoint tulis hanya menerima **POST + `application/json`** (menahan CSRF form lintas-situs).
- **Anti pengambilalihan akun:** email yang sudah terdaftar via Google tidak bisa "didaftarkan" dengan password; akun email yang belum terverifikasi kehilangan password lamanya begitu pemilik email masuk lewat Google.
- Token Google diverifikasi: tanda tangan (endpoint Google), `aud`, `iss`, `exp`, **`email_verified`**.
- Data dari klien disaring & dibatasi ukurannya sebelum disimpan (`save-progress.php`).
- `database/`, `docs/`, `tools/` diblokir lewat `.htaccess` / `router.php`; `*.db` masuk `.gitignore`.
- Data yang disimpan: email, nama, avatar (Google), hash password, progress permainan. Tidak ada pelacak pihak ketiga selain Google Sign-In & Google Fonts.
- **Catatan produksi:** wajib HTTPS; isi `GOOGLE_CLIENT_ID` via env; pertimbangkan verifikasi email & kebijakan privasi sebelum publik.

## 8. Metrik keberhasilan (usulan)

| Metrik | Target awal |
|---|---|
| Pemain menyelesaikan Episode 1–3 | ≥ 60% dari yang memulai |
| Pemain yang kembali pakai "Lanjutkan" | ≥ 40% |
| Error JS tak tertangani per 1.000 sesi | < 5 |
| Waktu muat episode pertama (4G) | < 3 dtk sampai teks pertama |

## 9. Roadmap

| Rilis | Isi |
|---|---|
| **0.2** (ini) | Audio, skip/auto/backlog/kecepatan teks, save slot, tampilan akun, sinkron, perbaikan keamanan |
| **0.3** | Selesaikan jalur Chapter 1 + ending bab; kompres aset ke WebP; musik & SFX final; pilihan berdampak lebih banyak (flag kedekatan) |
| **0.4** | Verifikasi email, lupa/ganti password, profil; galeri/CG; pencapaian |
| **0.5** | Chapter 2; sprite berdiri di layar (posisi kiri/kanan/tengah) & animasi ekspresi |
| **1.0** | Hosting produksi (HTTPS), kebijakan privasi, analitik ringan |

## 10. Risiko & pertanyaan terbuka

| Risiko / pertanyaan | Mitigasi / usulan |
|---|---|
| Aset PNG besar membuat HP lambat | Konversi WebP + resize (`docs/ASSETS.md`) |
| Audio buatan sintesis terdengar sederhana | Ganti file `.mp3` dengan nama sama; pastikan lisensi |
| Tanpa verifikasi email, akun email bisa dibuat atas nama orang lain | Verifikasi email (FR-47) sebelum rilis publik |
| Hosting GitHub Pages tidak bisa PHP | Mode tamu tetap jalan; fitur akun butuh hosting PHP |
| Konflik data bila pemain main offline di dua perangkat | Aturan merge: union progress, slot terbaru menang, flag dari sisi terbaru |
| Apakah game over/ending buruk diperlukan? | Engine mendukung `sceneNext: "__end"`; keputusan penulis |
