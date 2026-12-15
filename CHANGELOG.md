# Changelog

Format mengikuti [Keep a Changelog](https://keepachangelog.com/id/1.1.0/) dan [SemVer](https://semver.org/lang/id/).

## [0.2.1] — 2026-12-14

### Diperbaiki
- Menu bisa tampil kosong bila browser masih menyimpan file JS/CSS versi lama: semua berkas kini diberi `?v=` dan server menyuruh browser selalu memeriksa versi terbaru.
- Bila menu gagal dimuat, tampil pesan error (bukan kartu kosong).

## [0.2.0] — 2026-12-14

### Ditambahkan
- **Audio:** BGM (4 lagu, crossfade, lanjut mulus antar-episode) dan 15 SFX; field `bgm`/`sfx` di JSON; volume utama/musik/efek + bisu; layar "Ketuk untuk mulai" bila autoplay diblokir.
- **Kontrol baca:** Skip (teks sudah dibaca / semua), Auto-play, Backlog, kecepatan teks (5 level), kecepatan auto, ukuran teks, pintasan keyboard. Klik saat teks diketik langsung menampilkan teks penuh.
- **Save:** autosave tiap baris, 3 slot manual, "Lanjutkan" tepat di baris terakhir, muat dari menu & menu jeda.
- **Akun:** kartu akun (avatar, nama, email, penyedia, status sinkron) untuk pengguna login; banner untuk tamu; mode tamu yang diingat; sinkron progress+save+flag+teks-dibaca dengan merge; progress tamu digabung ke akun; keluar membersihkan data lokal.
- Ganti background di tengah episode (`background` per dialog).
- `data/chapters.json` (daftar episode dinamis), `tools/validate-story.js`, `tools/audio/gen_audio.py`, CI GitHub Actions.
- Dokumen: PRD, Design, Git Workflow, Format Cerita, Aset.

### Diubah
- Tema visual baru ("Pagi di Harapan Bangsa"): font Baloo 2 + Nunito; semua warna/font di `src/css/theme.css`.
- Tailwind dihapus (tidak dipakai) — tidak ada lagi build CSS.
- `epsd7.json` kini berisi layar "bersambung" sementara.

### Diperbaiki
- Enter/Spasi/klik tidak lagi melompati pilihan (di ep3 sebelumnya melempar pemain ke menu).
- Spasi/Enter saat kartu judul tidak lagi menggeser dialog pertama.
- Episode kosong/rusak menampilkan pesan dan tombol kembali, bukan macet di "Memuat episode...".
- Progress sebelumnya tidak pernah tersinkron ke server (sesi tidak dicek di `play.html`).
- Episode ditandai selesai saat **diselesaikan**, bukan saat dituju.
- Label nama karakter lolos kontras WCAG AA.

### Keamanan
- Anti pengambilalihan akun via register & pre-hijacking (Google ↔ email).
- Verifikasi token Google: `email_verified`, `iss`, `exp`.
- Sesi: `HttpOnly`, `SameSite=Lax`, `session_regenerate_id` saat login.
- Pembatas percobaan login; endpoint tulis hanya POST + JSON.
- `database/` diblokir (`.htaccess`, `router.php`); `*.db` di `.gitignore`.
- Data progress dari klien disaring & dibatasi ukurannya.

## [0.1.0]
- Versi awal: engine dasar, Episode 1–6, login email & Google.
