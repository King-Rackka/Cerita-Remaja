# Panduan sistem pilihan dan hubungan

Untuk mencoba episode dan kondisi tertentu secara terpisah dari progres pemain, lihat [Mode pengembangan](DEVELOPMENT_MODE.md).

Panduan ini menjadi patokan penulis Cerita Remaja untuk membuat pilihan yang berdampak lintas episode dan chapter. Contoh di bawah bersifat ilustrasi dan belum diterapkan ke naskah yang ada.

## Konsep

- Setiap pilihan penting memiliki `decisionId` unik di seluruh game dan `optionId` unik dalam keputusan itu.
- `relationships` berisi perubahan poin terhadap ID karakter. Nilai awal 0, delta bilangan bulat dari -100 sampai 100. Tidak ada batas total bawaan.
- Riwayat keputusan disimpan berurutan. Total hubungan dihitung dari riwayat tersebut sehingga pilihan yang sama tidak memberi poin dua kali.
- Mengganti keputusan yang sudah tercatat menghapus keputusan sesudahnya dari riwayat hubungan. Flag lama yang tidak ditulis ulang masih dapat tersisa. Untuk konsekuensi keputusan baru, gunakan `whenDecision` atau `whenRelationship` agar riwayat menjadi sumber utama.
- Autosave dan slot manual menyimpan riwayat beserta posisi dan flag. Pemain tamu menyimpan di perangkat. Pemain login dapat menyinkronkan progres ke akun.
- Memuat slot mengembalikan riwayat pada saat slot dibuat. Save lama yang belum memiliki riwayat hubungan dimulai dengan 0 poin. Saat sinkronisasi, riwayat dari progres dengan waktu pembaruan terbaru dipilih sebagai satu kesatuan.

## 1. Menulis pilihan

Contoh baris dialog dalam `scenes`. Tujuan `__scene:...` harus ada dalam episode yang sama.

```json
{
  "text": "Mau duduk di mana, ya?",
  "choices": [
    {
      "label": "Duduk sama Yoga",
      "decisionId": "ch1_duduk",
      "optionId": "yoga",
      "relationships": { "yoga": 10 },
      "next": "__scene:dudukYoga"
    },
    {
      "label": "Duduk sama Zafira",
      "decisionId": "ch1_duduk",
      "optionId": "zafira",
      "relationships": { "zafira": 10 },
      "next": "__scene:dudukZafira"
    }
  ]
}
```

ID diawali huruf dan hanya boleh berisi huruf, angka, garis bawah, atau tanda hubung, maksimal 64 karakter. Gunakan ID karakter konsisten, misalnya `yoga`, `zafira`, dan `keysha`. Pilihan tanpa ID tetap dapat memakai `flag` dan `next` seperti format lama.

## 2. Memunculkan dialog bersyarat

Tambahkan `condition` pada baris dialog. Baris yang tidak memenuhi kondisi dilewati.

```json
{
  "speaker": "Yoga",
  "text": "Eh, makasih ya kemarin udah duduk bareng gue.",
  "condition": {
    "whenDecision": { "ch1_duduk": "yoga" },
    "whenRelationship": { "yoga": { "gte": 10 } }
  }
}
```

`gte` berarti minimal, `lte` berarti maksimal. Keduanya inklusif dan boleh digabung. Semua kondisi yang ditulis harus terpenuhi. `when` tetap mendukung pemeriksaan flag lama dengan kesamaan nilai persis.

Berikan dialog netral setelah dialog bersyarat bila adegan tetap membutuhkan dialog untuk pemain lain. Jangan menaruh pilihan penting pada baris bersyarat tanpa memastikan jalur alternatifnya.

## 3. Mengarahkan cabang

Pada pilihan, `condNext` diperiksa berurutan. Tujuan pertama yang cocok digunakan. Jika tidak ada yang cocok, engine memakai `next`.

```json
{
  "label": "Ajak ngobrol",
  "next": "__scene:obrolanBiasa",
  "condNext": [
    {
      "whenRelationship": { "yoga": { "gte": 20 } },
      "next": "__scene:obrolanDekat"
    },
    {
      "whenDecision": { "ch1_duduk": "yoga" },
      "next": "__scene:obrolanDulu"
    }
  ]
}
```

Tuliskan pilihan di akhir scene. Adegan dapat kembali ke jalur utama lewat `sceneNext`. Gunakan cabang pendek untuk dialog khusus, lalu gabungkan lagi bila alur utama sama.

## 4. Pindah episode dan chapter

- `next: "epsd_4"` melanjutkan ke episode 4 dalam chapter yang sama.
- `next: "ch2:epsd_1"` pindah ke episode 1 Chapter 2. Daftarkan tujuan di `data/chapters.json` dan buat `data/chapter2/epsd1.json` terlebih dahulu.
- `next: "__scene:nama"` pindah ke scene dalam episode yang sama.
- Tanpa `next`, atau dengan `sceneNext` bernilai `"__end"`, permainan kembali ke menu.

Pemilihan chapter memulai episode pertama yang tersedia. Chapter berikutnya terbuka setelah tahap episode pada chapter sebelumnya selesai dan chapter baru memiliki episode yang tersedia. Status `soon` dan `draft` belum dapat dimainkan dari pemilih chapter. Episode bernomor seperti 3A dan 3B dihitung sebagai satu tahap. Untuk rute dengan nama lain, isi `progressGroup` yang sama pada metadata episode alternatif.

## 5. Alur kerja penulis

1. Tentukan ID keputusan dan karakter sebelum menulis cabang.
2. Catat dampak awal dan adegan yang akan memakai dampaknya.
3. Tulis jalur alternatif dan jalur netral, lalu daftar episode di manifest.
4. Jalankan `npm run validate` untuk memeriksa struktur, ID, dan tujuan cabang.
5. Mainkan jalur berbeda, simpan dan muat ulang, lalu periksa konsekuensinya di episode berikutnya.

Poin adalah mekanik naratif lokal pada klien. Nilainya tidak dirancang sebagai bukti anti-manipulasi untuk kompetisi atau hadiah.
