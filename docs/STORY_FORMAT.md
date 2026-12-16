# Format Cerita (JSON)

Untuk keputusan ber-ID, poin hubungan, kondisi dialog, dan perpindahan chapter, lihat [Panduan sistem pilihan dan hubungan](STORY_SYSTEM.md).

Setiap episode = satu file `data/chapter<N>/epsd<ID>.json`, dan **harus didaftarkan** di `data/chapters.json`.
Setelah mengedit, jalankan `npm run validate`.

## 1. Daftarkan episode — `data/chapters.json`

```json
{ "chapters": [ { "id": "1", "title": "Chapter 1", "episodes": [
  { "id": "1",  "key": "epsd_1",  "title": "Episode 1" },
  { "id": "3a", "key": "epsd_3a", "title": "Episode 3A", "note": "Rute Cewek" },
  { "id": "7",  "key": "epsd_7",  "title": "Episode 7",  "status": "draft" }
] } ] }
```

- `id` → nama file (`epsd7.json`) dan parameter URL. `key` → selalu `epsd_<id>`; dipakai di `next`.
- `status`: `"draft"` (label "dalam pengerjaan", tetap bisa dibuka) atau `"soon"` (tombol nonaktif).

## 2. Episode linear (paling sederhana)

```json
{
  "title": "Chapter 1",
  "subtitle": "Episode 2",
  "background": "src/images/background/background-kamar-sandhi.png",
  "bgm": "night",
  "next": "epsd_3",
  "dialogs": [
    { "text": "Malam itu terasa panjang." },
    { "speaker": "Sandhi", "text": "Besok hari pertama gua...",
      "character": { "key": "sandhi", "src": "src/images/characters/Sandhi/Sandhi-(Muka Datar-BajuBiasa).png" } },
    { "speaker": "Sandhi", "text": "(Mematikan lampu dan tidur)", "action": true, "sfx": "lamp" }
  ]
}
```

| Field episode | Wajib | Keterangan |
|---|---|---|
| `title`, `subtitle` | tidak | Kartu judul 4 dtk di awal. Keduanya `null`/kosong → langsung mulai. |
| `background` | ya | Gambar latar awal. |
| `bgm` | tidak | Nama musik (lihat §6). Dilanjutkan mulus bila sama dengan episode sebelumnya. |
| `dialogs` **atau** `scenes` | ya | Linear atau bercabang. |
| `next` | tidak | Episode berikutnya. **Tanpa `next` = akhir** → kembali ke menu. |

## 3. Satu baris dialog

| Field | Keterangan |
|---|---|
| `text` | **Wajib.** Isi teks. |
| `speaker` | Nama di label. Kosong = narasi (kotak gelap di tengah). |
| `character` | `{ "key", "src", "position" }`. `key` memilih warna dari `--char-<key>` di `theme.css`. `position: "right"` memindah portrait ke kanan. Tanpa `character` = narasi. |
| `action` | `true` → teks miring (aksi/pikiran). |
| `background` | Ganti latar mulai baris ini (crossfade). |
| `bgm` | Ganti musik mulai baris ini. `null` = hentikan musik. |
| `sfx` | Efek suara: `"knock"` atau `["door", "footsteps"]`. |
| `choices` | Pilihan (§4). **Taruh di baris terakhir scene.** |

> Sprite hilang? Engine mencoba ekspresi lain karakter yang sama (`Senyum`, `Muka Datar`, `Bertanya`) sebelum menyembunyikan portrait. Validator memberi peringatan.

## 4. Pilihan & percabangan

```json
{
  "text": "(Duduk dimana ya...)",
  "choices": [
    { "label": "Duduk di sebelah cowok",
      "flag": { "route": "cowok" },
      "next": "__scene:routeYoga" },
    { "label": "Duduk di sebelah cewek",
      "flag": { "route": "cewek" },
      "condNext": [ { "when": { "route": "cowok" }, "next": "__scene:routeYogaAuto" } ],
      "next": "__scene:routeKeysha" }
  ]
}
```

| Field pilihan | Keterangan |
|---|---|
| `label` | **Wajib.** Teks tombol. |
| `flag` | Objek yang disimpan ke progress (mis. `{"route":"cewek"}`). Bertahan antar-episode & di save. |
| `next` | Tujuan: `"epsd_4"` (episode) atau `"__scene:nama"` (scene di episode yang sama). |
| `condNext` | Daftar `{when:{flag:nilai}, next}`; yang pertama cocok menggantikan `next`. |

## 5. Episode bercabang (`scenes`)

```json
{
  "background": "src/images/background/background-LorongSekolah-Pagi.jpg",
  "start": "initial",
  "next": "epsd_6",
  "scenes": {
    "initial": [ { "text": "...", "choices": [ { "label": "A", "next": "__scene:a" }, { "label": "B", "next": "__scene:b" } ] } ],
    "a": [ { "text": "Jalur A" } ],
    "b": [ { "text": "Jalur B" } ]
  },
  "sceneNext": { "b": "__end" }
}
```

- Scene yang habis → lanjut ke `next` episode, kecuali ada `sceneNext[scene]`:
  `"epsd_x"` (episode lain), `"__scene:y"` (scene lain), atau `"__end"` (akhiri & kembali ke menu).
- Semua scene harus berisi minimal 1 dialog (validator memeriksa).

## 6. Audio yang tersedia

| BGM | Suasana | Dipakai di |
|---|---|---|
| `night` | malam, reflektif | Ep 1–2 |
| `morning` | pagi cerah | Ep 3, 3A, 3B |
| `calm` | tenang / ruang guru | Ep 4–5 |
| `class` | kelas, ceria santai | Ep 6–7 |

SFX: `click, choice, ding, knock, footsteps, door, bell, surprise, lamp, sparkle, pop, think, pageflip, awkward, tick`
(`click`, `choice`, `ding`, `tick` dipakai UI; sisanya untuk adegan).

Menambah suara baru: taruh `.mp3` di `src/audio/bgm/` atau `src/audio/sfx/`, lalu daftarkan namanya di `src/js/audio.js` (`BGM` / `SFX`).

## 7. Menambah karakter

1. Taruh sprite: `src/images/characters/<Nama>/<Nama>-(<Ekspresi>-<Seragam>).png`.
2. Tambah warna di `src/css/theme.css`: `--char-<key>: #xxxxxx;`.
3. Pakai `"character": { "key": "<key>", "src": "..." }` di dialog.

## 8. Kesalahan yang sering terjadi

| Gejala | Penyebab |
|---|---|
| Layar "File episode rusak atau kosong" | JSON tidak valid / file 0 byte |
| Pilihan tidak muncul | `choices` bukan di baris terakhir, atau kurang dari 2 opsi |
| Musik tidak bunyi | Nama `bgm` salah ketik; browser memblokir autoplay (ketuk layar mulai) |
| Episode tak muncul di menu | Belum didaftarkan di `data/chapters.json` |
