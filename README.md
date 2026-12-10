# SIM Surat

Sistem informasi surat sederhana untuk **satu jenis surat (surat keluar)**. Dibuat sebagai
kerangka uji coba: sudah jalan, mudah ditambah jenis surat lain nanti.

- Frontend: React 19 + TypeScript + Vite → deploy ke **Netlify**
- Backend: **Supabase** (Postgres + Auth + Storage), project `jdktdfxkfsvvzbegbnja`

---

## 1. Prasyarat

| Kebutuhan | Versi | Cek |
|---|---|---|
| Node.js | 20.19+ (dipakai 24.x) | `node -v` |
| npm | 10+ | `npm -v` |
| Git | bebas | `git --version` |
| Supabase CLI | 2.x (opsional) | `supabase --version` |
| Netlify CLI | 17.x (opsional) | `netlify --version` |

```powershell
npm i -g supabase netlify-cli
```

---

## 2. Pasang dependency

```powershell
npm install
```

---

## 3. Isi kredensial

1. Salin `.env.example` menjadi `.env`.
2. Buka Supabase Dashboard → **Project Settings → API**.
3. Isi dua nilai berikut:

```
VITE_SUPABASE_URL=https://jdktdfxkfsvvzbegbnja.supabase.co
VITE_SUPABASE_ANON_KEY=<anon / publishable key>
```

> **Jangan** menaruh `service_role` / `secret key` di `.env` frontend. Semua variabel
> berawalan `VITE_` ikut ter-bundle dan bisa dibaca siapa pun yang membuka DevTools.

---

## 4. Terapkan skema database

Ada dua cara. Pilih salah satu.

### Cara A — SQL Editor (paling cepat untuk uji coba)

Buka **SQL Editor** di Supabase, lalu jalankan berurutan:

1. `supabase/migrations/20261210090000_init.sql`
2. `supabase/migrations/20261210090100_rls.sql`
3. `supabase/seed.sql` (opsional, membuat akun admin + 1 surat contoh)

### Cara B — Supabase CLI

```powershell
supabase login
supabase link --project-ref jdktdfxkfsvvzbegbnja
supabase db push
```

Seed dijalankan manual sekali lewat SQL Editor (`supabase/seed.sql`), karena berisi
password contoh.

---

## 5. Buat akun admin

Cara paling aman (tanpa menulis password ke SQL):

1. Dashboard → **Authentication → Users → Add user**
2. Email: `admin@simsurat.id`
3. Password: pilih sendiri, minimal 12 karakter
4. **User Metadata**:
   ```json
   { "nama": "Administrator", "role": "admin" }
   ```
5. Centang *Auto confirm user*.

Profil di tabel `public.profiles` dibuat otomatis oleh trigger `handle_new_user()`.

Kalau memakai `seed.sql`, akun siap pakai: `admin@simsurat.id` / `Admin#12345` —
**ganti password sebelum dipakai di luar uji coba.**

---

## 6. Jalankan

```powershell
npm run dev
```

Buka <http://localhost:5173>. Alur uji coba:

1. Masuk dengan akun admin.
2. **Buat surat** → isi tujuan & perihal → kartu agenda terisi langsung.
3. **Simpan** → nomor surat diterbitkan server, Anda diarahkan ke lembar surat.
4. **Tandai terkirim**, **cetak** (Ctrl+P), atau lampirkan PDF.
5. **Akun & pengaturan** → ubah nama instansi, kode surat, kota, penandatangan bawaan.

---

## 7. Deploy

### 7a. GitHub Pages (dipakai sekarang)

Repo: <https://github.com/kepegrsudluwuk/surat> → situs:
<https://kepegrsudluwuk.github.io/surat/>

Workflow `.github/workflows/deploy-pages.yml` build dan deploy otomatis setiap
push ke `main`. Yang perlu dilakukan **sekali saja**:

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
   Langkah ini tidak bisa diotomatiskan dari workflow: membuat situs Pages
   butuh wewenang admin, sedangkan `GITHUB_TOKEN` tidak memilikinya.
2. Setelah Pages aktif, jalankan ulang workflow: **Actions → Deploy ke GitHub
   Pages → Re-run all jobs** (atau push commit baru).
3. Supabase → **Authentication → URL Configuration**:
   - *Site URL*: `https://kepegrsudluwuk.github.io/surat/`
   - *Redirect URLs*: tambahkan
     `https://kepegrsudluwuk.github.io/surat/` dan `http://localhost:5173`

Catatan teknis:

- `VITE_BASE=/surat/` di-set oleh workflow (project page GitHub butuh awalan
  nama repo). Tanpa itu, aset akan 404.
- GitHub Pages tidak punya aturan rewrite, jadi workflow menyalin
  `dist/index.html` menjadi `dist/404.html`. Itulah yang membuat tautan dalam
  seperti `/surat/<id>` tetap terbuka saat di-refresh.
- Kunci Supabase ditulis langsung di file workflow. Aman karena
  anon/publishable key memang publik — nilainya pasti ikut ter-bundle ke
  JavaScript. Kalau ingin dipindah, gunakan *Settings → Secrets and variables →
  Actions → Variables* dan ganti dua baris `env` di workflow.

### 7b. Netlify (alternatif, tetap didukung)

1. Netlify → **Add new site → Import an existing project** → pilih repo ini.
2. Build command `npm run build`, publish directory `dist` (sudah ada di
   `netlify.toml`).
3. **Site configuration → Environment variables**, tambahkan
   `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
4. Jangan set `VITE_BASE` — biarkan kosong supaya `base` menjadi `/`.
5. Di Supabase → **Authentication → URL Configuration**, tambahkan domain
   Netlify.

`public/_redirects` dan `netlify.toml` sudah menangani SPA fallback.

---

## 8. Struktur

```
.
├─ index.html
├─ netlify.toml                # build + SPA redirect + header keamanan
├─ public/_redirects
├─ supabase/
│  ├─ config.toml
│  ├─ migrations/
│  │  ├─ 20261210090000_init.sql   # tabel, trigger, fungsi
│  │  └─ 20261210090100_rls.sql    # RLS, hak kolom, storage policy
│  └─ seed.sql
└─ src/
   ├─ App.tsx                  # rute + guard login + lazy load
   ├─ components/              # AppShell, SlipSurat, Field, StatusPill, Toast
   ├─ hooks/                   # useAuth, useSurat, usePengaturan
   ├─ lib/                     # supabase client, tipe, format, pesan error
   ├─ pages/                   # Login, SuratList, SuratBaru, SuratDetail, Akun
   └─ styles/app.css           # token desain + seluruh tampilan
```

---

## 9. Model keamanan

| Objek | Aturan |
|---|---|
| `surat` INSERT | **Tidak ada** policy insert. Hanya bisa lewat RPC `buat_surat()` (`security definer`), sehingga nomor tidak bisa dipalsukan. |
| `surat` UPDATE | Hanya pembuat atau admin. Kolom nomor, tahun, `created_by` tidak di-*grant* → tidak bisa diubah. |
| `surat` DELETE | Hanya pembuat atau admin, dengan konfirmasi di UI. |
| `profiles` | User hanya bisa ubah `nama`, `nip`, `jabatan`. Kolom `role` tidak di-*grant* → tidak bisa menaikkan hak akses sendiri. |
| `pengaturan` | Dibaca semua user, diubah hanya admin (policy + RLS). |
| `penomoran` | Tidak dapat diakses langsung sama sekali. |
| Storage | Bucket privat, file disimpan di folder `<user_id>/`, akses lewat *signed URL* 120 detik. |
| Password | Disimpan di `auth.users` (bcrypt), tidak pernah menyentuh tabel publik. |

**Penomoran atomik.** Nomor diambil dengan satu `INSERT ... ON CONFLICT DO UPDATE ...
RETURNING` di tabel `penomoran`, sehingga dua user yang menyimpan bersamaan tetap
mendapat nomor berbeda. Tidak ada `max(nomor) + 1`.

---

## 10. Yang belum ada (tahap berikutnya)

- Surat masuk + agenda masuk + disposisi berjenjang
- Kode klasifikasi arsip & jadwal retensi (JRA)
- Tanda tangan elektronik (BSrE untuk instansi pemerintah, atau QR + hash untuk internal)
- Template surat & surat massal
- Import data lama dari Excel
- Notifikasi email/WhatsApp
- Log audit perubahan data

Tambahkan satu per satu di `supabase/migrations/` agar riwayat skema tetap terlacak.
