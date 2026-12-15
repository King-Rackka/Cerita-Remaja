# Cerita Remaja — Visual Design Guide v1.0

Status: **baseline visual untuk review dan persetujuan**. Berlaku untuk karakter dan background baru. Referensi utama karakter adalah gambar Sandhi yang telah disetujui dalam percakapan proyek; ilustrasi konsep/infografis bukan pengganti master karakter.

## 1. Art direction
- Genre: visual novel kehidupan remaja berlatar Indonesia.
- Gaya: anime semi-realistis, line art bersih, cel-shading halus, detail pakaian dan rambut konsisten, proporsi manusia natural (bukan chibi).
- Nuansa: hangat dan natural untuk adegan sehari-hari; mood bisa berubah mengikuti cerita tanpa mengubah identitas dunia visual.
- Palet panduan: navy `#25354B`, teal `#477C78`, warm skin `#E6C7A5`, ivory `#F3F0E9`. Ini panduan harmonisasi, bukan warna wajib untuk seluruh pakaian dan lokasi.

## 2. Character sprite — aturan wajib
- **Referensi master:** gunakan sprite karakter yang sudah disetujui sebagai sumber utama identitas; jangan menggambar ulang dari ingatan ketika membuat variasi.
- **Framing:** kepala utuh hingga pinggul/awal paha terlihat; kepala tidak terpotong, sedikit ruang di atas rambut; karakter terpusat. Posisi wajah, ukuran kepala, bahu, pinggang, dan skala antarekspresi harus sejajar.
- **Sudut:** menghadap kamera atau sangat sedikit 3/4, kepala tegak pada pose default.
- **Pose default:** kedua tangan turun natural di sisi badan, tidak masuk saku; pose khusus hanya atas permintaan.
- **Format:** PNG RGBA dengan alpha transparan sungguhan (tidak boleh hitam/putih/checkerboard yang menyatu dalam gambar), tanpa bayangan/latar buatan, teks, watermark, atau properti tambahan.
- **Canvas:** rasio 3:4, target 1536×2048 px; konsisten per karakter. Framing tetap mengacu ke master meski kanvas berbeda.
- **Rendering:** wajah dan anatomi semi-realistis, garis dan shading setara antar karakter, detail emblem seragam mengikuti master Sandhi.
- **Seragam:** kemeja putih, dasi navy, celana/rok abu-abu, emblem sekolah sesuai referensi Sandhi; detail identitas sekolah tidak diimprovisasi.
- **Ekspresi:** ubah mata, alis, mulut dan perubahan wajah minor yang masuk akal; jangan mengubah bentuk kepala, warna mata, rambut, kacamata, kostum, orientasi atau framing.
- **Ekspresi standar:** neutral, slight-smile, smile-teeth, sad, angry, surprised, confused, embarrassed (dibuat sesuai kebutuhan cerita, bukan wajib sekaligus).
- **Kostum berbeda:** buat set terpisah untuk seragam dan casual; identitas wajah/rambut tetap sama.

## 3. Identitas karakter
| Karakter | Identitas tetap | Status |
|---|---|---|
| Sandhi | Rambut hitam pendek, tatapan relatif tegas/cuek; master mengikuti sprite yang disetujui | Ada aset; perlu verifikasi ekspresi senyum berseragam |
| Angga | Rambut gelap agak messy/bervolume, kacamata bingkai hitam, mata lebih lembut; tetap satu sekolah dengan Sandhi | Konsep; master final belum disetujui |
| Keysha, Yoga, Zafira, Rizki, Siska | Pertahankan ciri masing-masing dari aset repo saat ini sampai ada persetujuan redesign | Audit visual diperlukan |

Jangan menimpa sprite existing tanpa review. Untuk Angga, gunakan referensi foto sebagai inspirasi ciri umum, bukan reproduksi wajah foto secara identik.

## 4. Background
- **Canvas:** landscape 16:9, minimum 1920×1080 px (lebih besar boleh dengan komposisi identik).
- **Format:** PNG/JPG opaque; **background tidak transparan**. Tidak ada karakter, teks, UI, watermark, atau panel dialog yang tertanam.
- **Gaya:** anime environment semi-realistis dengan linework dan pencahayaan yang harmonis dengan sprite.
- **Perspektif:** eye-level natural, ruang tengah/bawah menyediakan area untuk sprite dan dialog box.
- **Continuity:** pintu, jendela, meja, papan tulis, bentuk bangunan, dan orientasi lokasi harus sama di versi pagi/siang/sore/malam; hanya cahaya dan mood berubah.
- **Waktu:** pagi segar, siang terang, sore hangat, malam lebih sejuk/gelap; hindari saturasi ekstrem.
- **Master lokasi:** gunakan background existing sebagai titik awal, evaluasi satu per satu sebelum redesign total.

## 5. Struktur aset dan penamaan
Gunakan folder yang **sudah ada**:
```text
src/images/
  characters/
    Sandhi/
    Angga/                 # hanya setelah aset Angga disetujui
  background/
docs/
  VISUAL_DESIGN_GUIDE.md
```
Jangan mengganti nama file lama atau mengubah path JSON/engine tanpa pengecekan referensi. Nama aset baru sebaiknya mengikuti konvensi yang sudah dipakai game, contohnya `Sandhi-(Senyum-SeragamSekolah).png` untuk aset yang dirujuk dalam `docs/ASET_HILANG.md`. Periksa ejaan dan huruf besar-kecil secara persis.

## 6. Alur approval & anti-drift
1. **Konsep:** buat satu desain dasar dengan referensi master dan panduan ini.
2. **Review:** cek wajah, rambut, proporsi, framing, warna, pakaian, pose, alpha, dan konsistensi dengan aset lama.
3. **Lock master:** setelah pengguna menyetujui, simpan master sebagai referensi tetap (identitas, palet, dan gambar).
4. **Variasi:** lakukan edit dari master yang disetujui; jangan memakai hasil variasi yang melenceng sebagai master baru.
5. **Perubahan besar:** redesign wajah, rambut, emblem, proporsi, tata letak lokasi, atau gaya rendering memerlukan persetujuan eksplisit dan revisi versi guide.
6. **QA sebelum commit:** inspeksi transparansi alpha, resolusi, posisi, tepi sprite, nama file, dan path JSON; uji tampil di game.

## 7. Prioritas pekerjaan
1. Lengkapi sprite `src/images/characters/Sandhi/Sandhi-(Senyum-SeragamSekolah).png` yang dicatat hilang di `docs/ASET_HILANG.md`.
2. Finalisasi master Angga berdasarkan referensi, seragam sama dengan Sandhi, tanpa latar, pose tangan di luar saku.
3. Audit karakter existing agar variasi tidak berubah identitas.
4. Audit background existing (kelas, lorong, halaman sekolah, ruang guru, kamar, jalan) sebelum membuat versi waktu lain.

**Catatan:** dokumen ini hanya mengunci pedoman. Belum mengubah atau menyetujui ulang file gambar yang ada.