# Aset yang Hilang (Bug Lama dari Project Sebelumnya)

Waktu migrasi cerita dari kode PHP lama ke JSON, saya cek satu-satu path
gambar yang direferensikan di kode dibanding file yang benar-benar ada di
`src/images/`. Ketemu 1 masalah:

## `Sandhi-(Senyum-SeragamSekolah).png` tidak ada

Kode lama (episode 3, 3A, 3B, 4, 5, 6) berkali-kali manggil file ini buat
nampilin ekspresi "Sandhi tersenyum pakai seragam sekolah", tapi file
tersebut **tidak pernah ada** dari awal di folder `characters/Sandhi/` —
ini bug lama yang kebawa dari project asli, bukan sesuatu yang saya rusak
pas migrasi.

Aset yang tersedia untuk Sandhi cuma:
- `Sandhi-(Muka Datar-BajuBiasa).png`
- `Sandhi-(Muka Datar-SeragamSekolah).png`
- `Sandhi-(Bersalah-SeragamSekolah).png`

**Solusi sementara yang sudah dipasang:** di `src/js/engine.js`, kalau
gambar gagal dimuat, otomatis fallback ke `Muka Datar-SeragamSekolah`
supaya nggak muncul gambar rusak/patah di layar.

**Yang perlu kamu lakukan:** gambar Sandhi versi senyum (pakai seragam
sekolah) itu perlu digambar/ditambahkan manual, taruh di:
```
src/images/characters/Sandhi/Sandhi-(Senyum-SeragamSekolah).png
```
Begitu file itu ada, otomatis dipakai — nggak perlu ubah kode apa pun.
