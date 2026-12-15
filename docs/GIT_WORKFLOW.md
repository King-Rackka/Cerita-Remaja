# Git Workflow

Repo: https://github.com/King-Rackka/Cerita-Remaja

Alur yang dipakai: **GitHub Flow** — `main` selalu bisa dimainkan; semua kerjaan lewat branch pendek + Pull Request (PR).
Cukup sederhana untuk tim kecil, tapi tetap rapi.

## 1. Branch

| Branch | Fungsi |
|---|---|
| `main` | Stabil, selalu lolos `npm run validate`. Tidak commit langsung (kecuali solo & perbaikan sepele). |
| `feat/<nama>` | Fitur engine/UI — `feat/auto-play`, `feat/profile-page` |
| `fix/<nama>` | Perbaikan bug — `fix/choice-skip` |
| `story/<episode>` | **Penulisan cerita** — `story/ep7`, `story/ch2-ep1` |
| `asset/<nama>` | Gambar/audio — `asset/webp-sprites`, `asset/bgm-final` |
| `docs/<nama>` | Dokumen saja |
| `chore/<nama>` | Perawatan (CI, dependensi) |

Aturan nama: huruf kecil, pisahkan dengan `-`. Branch dihapus setelah merge.

## 2. Commit

Format [Conventional Commits](https://www.conventionalcommits.org/) — bahasa Indonesia atau Inggris, **konsisten**:

```
<tipe>(<area>): <ringkasan singkat, kata kerja>

<alasan/penjelasan bila perlu>
```

| Tipe | Pakai untuk |
|---|---|
| `feat` | fitur baru |
| `fix` | perbaikan bug |
| `story` | isi cerita (dialog, scene, episode) |
| `asset` | gambar / audio |
| `docs` | dokumen |
| `refactor` | ubah kode tanpa ubah perilaku |
| `style` | CSS/tema saja |
| `chore` | CI, config, rapikan |

Area umum: `engine`, `audio`, `save`, `auth`, `api`, `menu`, `theme`, `ep6`, …

Contoh:
```
feat(engine): tambah auto-play dan skip teks yang sudah dibaca
fix(engine): Enter/Spasi tidak lagi melompati pilihan
story(ep7): tulis adegan istirahat di kantin
asset(sprite): konversi sprite Sandhi ke WebP
docs(prd): update roadmap 0.3
```

Satu commit = satu perubahan yang utuh. Jangan campur cerita + engine dalam satu commit.

## 3. Alur kerja harian

```bash
git switch main && git pull                 # mulai dari main terbaru
git switch -c story/ep7                      # buat branch
# ... kerjakan ...
npm run validate                             # WAJIB sebelum commit kalau menyentuh data/ atau aset
git add -p                                   # pilih perubahan yang mau di-commit
git commit -m "story(ep7): tulis adegan kantin"
git push -u origin story/ep7
# buka Pull Request di GitHub -> review -> Squash and merge
git switch main && git pull && git branch -d story/ep7
```

### Pull Request
- Judul = format commit. Isi PR mengikuti template (`.github/pull_request_template.md`).
- Minimal 1 orang membaca (kalau sendirian: baca ulang diff-nya di GitHub sebelum merge).
- **Squash and merge** supaya riwayat `main` rapi.
- CI (`.github/workflows/validate.yml`) harus hijau: memeriksa cerita (`validate-story.js`) dan sintaks PHP.

## 4. Alur khusus: menulis cerita

1. Satu episode (atau satu bab kecil) = satu branch `story/...`.
2. Daftarkan episode di `data/chapters.json`, buat `data/chapterN/epsdX.json` (lihat `docs/STORY_FORMAT.md`).
3. `npm run validate` → perbaiki semua **ERROR**; baca **PERINGATAN**.
4. Main-kan sendiri dari menu (episode ada di grid) — cek pilihan, suara, dan ujung episode (tidak buntu).
5. Merge ke `main` hanya bila episode **tidak membuat game macet** (episode setengah jadi: beri `"status": "draft"` di `chapters.json`).

## 5. Aset (gambar & audio)

- Gambar: konversi ke **WebP** dulu (sprite ≤ 300 KB, background ≤ 400 KB). Jangan commit PNG mentah berukuran > 1 MB.
- Penamaan: lihat `docs/ASSETS.md`.
- Repo sudah ±30 MB. Bila aset terus bertambah dan repo terasa berat, pakai **Git LFS** untuk `*.png`, `*.jpg`, `*.webp`:
  ```bash
  git lfs install
  git lfs track "src/images/**" "*.mp3"
  git add .gitattributes
  ```
- Pastikan lisensi gambar/musik jelas dan tuliskan sumbernya di `docs/ASSETS.md`.

## 6. Rahasia & data pemain

- `.gitignore` sudah memblokir `database/*.db`, `.env`, `*.local.php`. **Jangan** pernah commit database, kata sandi, atau token.
- Konfigurasi rahasia lewat variabel lingkungan: `GOOGLE_CLIENT_ID`, `VN_DB_PATH` (lihat README).
- Kalau terlanjur commit file sensitif:
  ```bash
  git rm --cached database/game.db            # lepas dari git, file lokal tetap ada
  git commit -m "chore: berhenti melacak database"
  ```
  Jika **sudah ter-push** dan berisi data asli/rahasia: anggap bocor → ganti kredensial, lalu bersihkan riwayat (`git filter-repo`) dan *force push* — koordinasikan dengan tim.

## 6b. Versi & rilis

- Versi mengikuti **SemVer** (`MAJOR.MINOR.PATCH`) di `package.json`; catat di `CHANGELOG.md`.
- Rilis = tag di `main`:
  ```bash
  git tag -a v0.2.0 -m "v0.2.0: audio, save slot, akun"
  git push origin v0.2.0
  ```
- Hotfix: `fix/...` dari `main` → PR → tag patch (`v0.2.1`).

## 7. Push pertama ke repo yang sudah berisi file

Gejala: `! [rejected] main -> main (fetch first)`. Artinya repo GitHub sudah punya commit (mis. README bawaan).

```bash
git pull origin main --allow-unrelated-histories
# bila ada konflik README.md: pakai versi lokal
git checkout --ours README.md && git add README.md && git commit -m "chore: merge remote main"
git push -u origin main
```

## 8. Pemecahan masalah singkat

| Masalah | Solusi |
|---|---|
| `non-fast-forward` / rejected | `git pull --rebase origin <branch>` lalu push lagi |
| Salah commit di `main` | `git switch -c fix/x` (bawa commit) lalu `git switch main && git reset --hard origin/main` |
| Batalkan commit terakhir (belum push) | `git reset --soft HEAD~1` |
| Batalkan perubahan satu file | `git restore <file>` |
| Peringatan `LF will be replaced by CRLF` (Windows) | Aman; `.gitattributes` sudah menyeragamkan |
| Konflik merge | Buka file, hapus penanda `<<<<<<<`/`=======`/`>>>>>>>`, `git add`, lanjutkan (`git rebase --continue` / `git commit`) |
| Autentikasi gagal saat push | Pakai Personal Access Token (scope `repo`) atau `gh auth login` |

## 9. Checklist sebelum Pull Request

- [ ] `npm run validate` hijau
- [ ] Sudah dicoba di browser (desktop **dan** lebar HP)
- [ ] Tidak ada file rahasia/database ikut commit
- [ ] Dokumen ikut diperbarui (README / STORY_FORMAT / DESIGN / PRD bila perlu)
- [ ] `CHANGELOG.md` diisi untuk perubahan yang terlihat pemain
