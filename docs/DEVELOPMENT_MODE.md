# Mode pengembangan

Pemilih episode tersedia untuk pengujian melalui **Pilih Chapter → Alat Pengembangan** ketika server mengaktifkan `VN_MODE=development`. Pengaturan pemain tidak memiliki sakelar mode ini.

## Menjalankan secara lokal

Default tanpa konfigurasi adalah production.

PowerShell

```powershell
$env:VN_MODE = "development"
npm start
```

Bash

```bash
VN_MODE=development npm start
```

Untuk Apache/PHP-FPM, atur environment `VN_MODE` pada konfigurasi server PHP. Mulai ulang layanan jika diperlukan. Hapus variabel atau gunakan nilai `production` saat rilis.

## Cara menguji

1. Buka **Pilih Chapter → Alat Pengembangan**.
2. Pilih chapter dan episode, termasuk episode berstatus draft.
3. Pilih progres baru, salinan progres pemain lokal, atau progres uji dari tab ini.
4. Bila perlu, masukkan tambahan hubungan seperti `{"yoga": 20}` dan flag seperti `{"route": "cowok"}`. Buka ringkasan untuk melihat kondisi dasar.
5. Jalankan uji coba. Menu jeda dapat kembali ke alat pengembangan. Gunakan **Hapus Progres Uji** untuk menghapus data uji tab ini.

Tambahan hubungan berlaku sebagai satu keputusan uji `dev_seed`. Saat menjalankan ulang dengan tambahan baru, nilai seed sebelumnya diganti. Flag tambahan menimpa flag dengan nama yang sama.

## Isolasi dan rilis

- Progres uji tersimpan di `sessionStorage` tab dan tidak dikirim ke akun. Salinan progres pemain dibuat saat pengujian dimulai. Save pemain tetap terpisah.
- Mode normal memilih chapter dan melanjutkan episode secara otomatis. Draft serta episode terkunci tidak dapat dibuka melalui alur normal.
- Tautan `dev=1` diperiksa terhadap konfigurasi server. Jika konfigurasi tidak dapat dibaca, mode pengembangan dinonaktifkan.
- Jangan aktifkan `VN_MODE=development` di server publik. Mode ini ditujukan untuk pengembang di lingkungan tepercaya dan tidak memiliki autentikasi khusus.
- JSON cerita yang disajikan sebagai file statis masih dapat diakses melalui URL. Jika naskah draft harus dirahasiakan, keluarkan dari paket rilis atau sajikan melalui backend dengan kontrol akses.
