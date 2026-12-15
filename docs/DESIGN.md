# Design — Cerita Remaja

Dokumen ini menjelaskan bahasa visual game dan **cara mengubahnya**.
Semua warna & font ada di satu file: **`src/css/theme.css`**. Ubah di sana, tidak perlu menyentuh CSS lain.

## 1. Konsep: "Pagi di Harapan Bangsa"

Suasana hangat dan akrab khas sekolah: **navy malam** (tenang, sebelum hari pertama) berpadu **kuning matahari pagi**
(harapan, awal baru). Dialog memakai **kertas krem** berbingkai warna karakter supaya terbaca jelas di atas
ilustrasi latar yang ramai.

| Peran | Pilihan | Alasan |
|---|---|---|
| Latar menu/modal | Gradasi navy `#0b1226 → #14213d → #1d2b53` | Gelap = ilustrasi & sprite menonjol |
| Aksen | Kuning-oranye `#fca311 → #ff7b00` | Hangat, satu-satunya warna "tombol utama" |
| Dialog | Krem `#fffdf7` + bingkai warna karakter | Terbaca di latar apa pun |
| Font judul | **Baloo 2** | Bulat, ramah, cocok tema remaja |
| Font isi | **Nunito** | Mudah dibaca di layar kecil, mendukung Latin Extended |

## 2. Token (`theme.css`)

### Warna
| Token | Nilai | Dipakai untuk |
|---|---|---|
| `--color-ink-900` | `#0b1226` | latar terdalam, layar mulai |
| `--color-ink-800` | `#14213d` | kartu/menu, teks di atas aksen |
| `--color-ink-700` | `#1d2b53` | permukaan terangkat |
| `--color-paper` | `#fffdf7` | bubble dialog |
| `--color-text` | `#f6f3ea` | teks di atas latar gelap |
| `--color-muted` | `rgba(246,243,234,.66)` | teks sekunder |
| `--color-accent` / `--color-accent-deep` | `#fca311` / `#ff7b00` | tombol utama, fokus, status "sedang" |
| `--color-on-accent` | `#14213d` | teks di atas aksen |
| `--color-link` | `#ffd37a` | judul seksi, tautan |
| `--color-success/danger/info` | `#34d399 / #fb7185 / #7dd3fc` | status |
| `--surface-1/2`, `--surface-modal`, `--backdrop` | kaca transparan | kartu, hover, modal |
| `--bubble-bg/-text/-border/-action-text` | krem / `#1f2433` / `#1d3557` / `#4a5163` | dialog |

### Warna karakter
`--char-sandhi #0097b2`, `--char-siska #d81b60`, `--char-zafira #f06bc4`, `--char-yoga #2f6bff`,
`--char-keysha #b667c9`, `--char-rizki #8d6e63`.
Dipakai untuk latar portrait, bingkai bubble, dan label nama (label otomatis **digelapkan 35%** agar teks putih lolos AA).
Karakter baru: tambah `--char-<key>` di sini, lalu pakai `"key": "<key>"` di JSON.

### Lain-lain
`--radius-sm/md/lg` (0.5/0.85/1.25 rem) · `--dur-fast/base/bg` (0.15/0.3/1 s) · `--text-scale` (diatur pemain: 0.9 / 1 / 1.15).

## 3. Tipografi

| Elemen | Font | Ukuran | Berat |
|---|---|---|---|
| Judul menu | Baloo 2 | `clamp(1.8rem, 6vw, 2.4rem)` | 800 |
| Judul kartu chapter | Baloo 2 | `clamp(1.75rem, 6vw, 3.75rem)` | 700 |
| Judul modal / seksi | Baloo 2 | 1.35 rem / 1.05 rem | 700 |
| Teks dialog | Nunito | `clamp(1rem, 2.6vw, 1.3rem) × --text-scale` | 400–600 |
| Label nama karakter | Nunito | `clamp(.7rem, 1.8vw, .875rem)` | 600 |
| UI (tombol, form) | Nunito | 0.82–1 rem | 700 |

Semua ukuran memakai `clamp()` sehingga otomatis menyesuaikan dari HP 360 px sampai desktop lebar.

## 4. Mengganti font / warna (langkah)

1. **Font:** ganti `--font-display` dan `--font-body` di `theme.css`, lalu ganti URL `<link href="https://fonts.googleapis.com/...">` di `index.html` dan `play.html` dengan font yang sama.
   Tanpa internet, font cadangan sistem (`system-ui`) dipakai otomatis.
2. **Warna:** ubah token di `theme.css`. Contoh tema "sore jingga": `--color-ink-800: #2b1b17; --color-accent: #ff8fab;`.
3. **Periksa kontras** teks vs latar (≥ 4,5:1 untuk teks biasa, ≥ 3:1 untuk teks besar). Nilai saat ini:

| Pasangan | Rasio |
|---|---|
| Teks `#f6f3ea` di atas `#14213d` | 14,4 : 1 |
| Teks bubble `#1f2433` di atas krem | 15,2 : 1 |
| Teks aksi `#4a5163` di atas krem | 7,8 : 1 |
| `--color-on-accent` di atas `--color-accent` / `--color-accent-deep` | 7,9 : 1 / 6,2 : 1 |
| Label nama (putih di atas warna karakter ×0,65) | 5,9 – 9,3 : 1 |

## 5. Layout

- **Layar game:** latar penuh (2 layer untuk crossfade) → sprite/portrait → bubble dialog di tengah-bawah → HUD kecil di kanan atas.
- **Dialog:** portrait bulat + bubble berdampingan (≥ 900 px) atau bertumpuk (HP). `position: "right"` membalik susunan.
- **Narasi** (tanpa karakter): kotak gelap transparan di tengah, teks putih.
- **Menu:** satu kartu tengah (maks 560 px) — banner tamu / kartu akun → Lanjutkan → Muat & Pengaturan → grid episode.
- **Breakpoint:** 640 px (pilihan berjajar), 720 px (label tombol HUD tampil), 900 px (dialog berdampingan).

## 6. Komponen

| Komponen | Perilaku & catatan |
|---|---|
| **Tombol utama** `.btn-primary` | Gradasi aksen, huruf Baloo 2. Satu per layar sebisa mungkin. |
| **Kartu "Lanjutkan"** | Kartu aksen besar: episode, "x menit lalu", kutipan baris terakhir. |
| **Kartu akun** | Avatar (foto Google / inisial), nama, email, chip penyedia (Google/Email) dan chip sinkron: abu = tamu, kuning = menyinkronkan, hijau = tersinkron, merah = gagal. |
| **Banner tamu** | Garis putus-putus aksen; ajakan masuk. |
| **Grid episode** | ✓ hijau = selesai; bingkai aksen = episode terakhir; garis putus = nonaktif. |
| **HUD** | Pil transparan kanan-atas: Auto, Skip, Log, Simpan, Menu. Aktif = latar aksen. Muncul setelah dialog dimulai. |
| **Modal** | Latar blur, tutup dengan Esc / klik luar / tombol ×, fokus terjebak di dalam modal. |
| **Toast** | Pil kecil di bawah, 1,2–2,2 dtk. |
| **Pilihan** | Tombol kaca gelap berbingkai warna karakter; hover = putih. Bisa dipilih dengan tombol angka 1–9. |

## 7. Gerak

- Teks diketik: 80 / 55 / 35 / 15 / 0 ms per karakter (Lambat → Instan).
- Latar berganti: crossfade 1 dtk. Kartu chapter: masuk 1 dtk, tampil, keluar 1 dtk (selesai ±3,2 dtk; dialog mulai di 4,2 dtk; klik untuk melewati).
- Transisi antar-episode: fade hitam 0,7–0,9 dtk.
- `prefers-reduced-motion`: semua animasi diperpendek hampir nol.

## 8. Audio

| Jenis | Aturan |
|---|---|
| BGM | Loop 36–58 dtk, mono 96 kbps; crossfade 1,2 dtk; volume default 60% × utama 80% |
| SFX | Pendek (0,05–4 dtk), mono 64 kbps; volume default 80% × utama |
| Pemetaan suasana | Malam = `night` (pelan, piano listrik) · pagi sekolah = `morning` · ruang guru/lorong = `calm` · kelas = `class` |
| Prinsip | Musik tidak boleh menutupi dialog; SFX hanya untuk aksi yang tertulis di teks (ketuk pintu, langkah, bel); tidak ada SFX saat Skip |

> Audio bawaan **dihasilkan lewat sintesis** (`tools/audio/gen_audio.py`) sebagai placeholder bebas lisensi.
> Ganti dengan karya final dengan menimpa file `.mp3` bernama sama.

## 9. Aksesibilitas — checklist

- [x] Fokus keyboard terlihat (`:focus-visible` aksen 3 px)
- [x] Semua kontrol bisa lewat keyboard; ikon punya `aria-label`
- [x] Modal: `role="dialog"`, `aria-modal`, Esc, jebakan fokus
- [x] Ukuran teks dapat diubah; kecepatan teks & auto dapat diubah
- [x] `prefers-reduced-motion`
- [x] Status sinkron ditulis (bukan hanya warna)
- [ ] Mode kontras tinggi / font disleksia (usulan v0.4)
- [ ] Subtitle untuk SFX penting (usulan)

## 10. Aset gambar

| Jenis | Rasio | Rekomendasi |
|---|---|---|
| Background | 16:9 | 1920×1080, WebP/JPG ≤ 400 KB |
| Sprite karakter | berdiri, transparan | tinggi ≤ 1400 px, **WebP ≤ 300 KB** |
| Nama berkas sprite | — | `<Nama>-(<Ekspresi>-<Pakaian>).png` mis. `Sandhi-(Senyum-SeragamSekolah).png` |

Detail lengkap & status aset: `docs/ASSETS.md`.
