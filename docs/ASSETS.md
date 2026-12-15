# Aset: gambar & audio

## 1. Status saat ini

| Jenis | Jumlah | Catatan |
|---|---|---|
| Background | 8 (2 belum dipakai: `KepalaSekolah-Pagi`, `home`) | PNG/JPG |
| Sprite karakter | 24 (6 karakter) | PNG, 13 berkas > 1 MB, total gambar ±26,7 MB |
| BGM | 4 | placeholder sintesis (`src/audio/bgm/`) |
| SFX | 15 | placeholder sintesis (`src/audio/sfx/`) |

Sprite yang belum dipakai di cerita mana pun: `Keysha-(SenyumManis)`, `Sandhi-(Terkejut)`, `Siska-(Marah)`, `Yoga-(Bertanya)`, `Yoga-(Tertawa)`.
`src/images/characters/Sandhi/image.jpg` tidak dipakai & tak sesuai konvensi nama — aman dihapus.
(`npm run validate` menampilkan daftar terbaru di bagian INFO.)

> Catatan: berkas `ASET_HILANG.md` lama dihapus. Sprite `Sandhi-(Senyum-SeragamSekolah)` dan `Sandhi-(Terkejut-SeragamSekolah)` yang dulu tercatat hilang **sekarang sudah ada**, dan engine punya cadangan otomatis bila sebuah ekspresi tidak ditemukan.

## 2. Konvensi nama

```
src/images/background/background-<Tempat>-<Waktu>.<png|jpg|webp>
src/images/characters/<Nama>[(<Peran>)]/<Nama>-(<Ekspresi>-<Pakaian>).<png|webp>
```
Ekspresi yang dipakai: `Senyum, SenyumTipis, SenyumManis, Muka Datar, Bertanya, Terkejut, Malu, Ngambek, Bersalah, Marah, Tertawa`.
Pakaian: `SeragamSekolah, SeragamGuru, BajuBiasa`.

Cadangan otomatis bila sprite tidak ada: engine mencoba ekspresi `Senyum` → `Muka Datar` → `Bertanya` (pakaian sama).

## 3. Mengecilkan gambar (sangat disarankan)

Target: sprite ≤ 300 KB, background ≤ 400 KB (1920×1080). Dengan WebP total gambar bisa turun dari ±27 MB ke ±3–5 MB.

```bash
# butuh libwebp (cwebp). Windows: scoop install libwebp | macOS: brew install webp
cwebp -q 82 -resize 0 1400 "Sandhi-(Senyum-SeragamSekolah).png" -o "Sandhi-(Senyum-SeragamSekolah).webp"
```
Lalu ganti ekstensi di file JSON (`.png` → `.webp`) dan jalankan `npm run validate`.
Alternatif tanpa instal: https://squoosh.app

## 4. Audio

- Format **MP3 mono**: BGM 96 kbps (loop 30–60 dtk, awal & akhir harus menyambung), SFX 64 kbps.
- Daftar nama & pemakaiannya: `docs/STORY_FORMAT.md` §6. Pemakaian per episode ada di field `bgm`/`sfx` di JSON.
- **Placeholder** dibuat oleh `tools/audio/gen_audio.py` (sintesis murni, tanpa sample → tidak ada masalah lisensi):
  ```bash
  pip install numpy scipy      # + ffmpeg terpasang
  npm run audio                # menimpa src/audio/**
  ```
  Edit progresi akor / tempo di `make_music()` untuk mengubah musiknya.
- **Mengganti dengan audio final:** timpa file `.mp3` yang namanya sama. Tidak perlu ubah kode.
- Tambah suara baru: taruh file, lalu tambahkan namanya di `src/js/audio.js` (`BGM` atau `SFX`).
- Catat sumber & lisensi setiap audio/gambar pihak ketiga di tabel di bawah.

| Berkas | Sumber | Lisensi |
|---|---|---|
| `src/audio/**` | Sintesis (`gen_audio.py`) | milik proyek |
| `src/images/**` | _isi: pembuat/sumber_ | _isi_ |

## 5. Pemetaan SFX → adegan saat ini

| SFX | Episode / baris |
|---|---|
| `lamp` | Ep2 #6 (mematikan lampu) |
| `bell` | Ep3 #0 (hari pertama masuk sekolah) |
| `footsteps` | Ep3 #5, Ep3B #19, Ep4 #19, Ep6 (Siska pergi, menuju meja) |
| `think` | Ep3 #10 |
| `surprise` | Ep3A #1 (Zafira terkejut) |
| `knock` | Ep4 #1, Ep6 #5 |
| `door` | Ep6 #7 |
| `awkward` | Ep5 pilihan C #5 (Siska pura-pura ngambek) |
| `sparkle` | Ep6 rute Keysha (malu) |
| `pop` | Ep6 rute Yoga (jempol) |
| `pageflip` | Ep6 (buka buku hal. 67) |
