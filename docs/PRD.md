# Product Requirements Document (PRD) — Web Kelas Digital Yearbook

**Versi:** 1.0  
**Tanggal:** 27 November 2026  
**Target Kelas Default:** XII PPLG - RPL 1 (Cleverzie — 34 Siswa, Angkatan 2026/2027 — dapat diubah dari `/admin`)

---

## 1. Visi & Tujuan Produk

Membangun website kelas yang berfungsi sebagai **Digital Yearbook, Galeri Momen, dan Arsip Kenangan (termasuk arsip foto aib)** yang dapat diakses publik secara bebas, dilengkapi fitur tambahan **Confess Wall** yang interaktif agar website tetap hidup dan sering dikunjungi ulang.

### Tujuan Utama (Goals)
- Menyediakan katalog profil 34 siswa yang rapi sekaligus menghibur lewat kontras foto formal dan foto santai/aib.
- Mengarsipkan foto kegiatan bersama dan momen kocak kelas dalam album terstruktur yang ringan dimuat di HP.
- Menghadirkan ruang *confess* anonim yang seru dengan mekanisme urgensi (*Burn After Reading*), diskusi singkat (*Reply Thread* + badge **OP**), dan hasil *Download Card* estetik siap bagikan ke Instagram Story.
- Memungkinkan pengurus kelas (multi-admin) memperbarui profil siswa, mengunggah album foto secara massal, dan memoderasi confess tanpa menyentuh kode.

### Bukan Tujuan (Non-Goals)
- **Tidak ada gerbang passcode atau login siswa** di halaman publik.
- **Tidak ada halaman registrasi admin publik (`/register`)** maupun manajemen *role* bertingkat (Super Admin vs Editor).
- **Tidak ada sistem antrean approval manual** sebelum confess tayang.
- **Tidak ada fitur upload foto oleh pengunjung publik** (upload galeri khusus lewat `/admin`).

### Anti-Goals (Kondisi Gagal Meski Secara Teknis Berjalan)
- Galeri lemot atau kuota storage 1 GB habis dalam beberapa minggu karena foto mentah tidak dikompresi.
- Hasil *Download Card* confess pecah, teks meluber, atau font custom hilang saat diunduh dari browser HP (Safari iOS / Chrome Android).
- Halaman `/confess` dibanjiri spam bot karena tidak ada validasi server-side.
- Pesan *Burn After Reading* yang sudah melewati `expires_at` masih tampil di feed atau masih bisa dibalas lewat API.

---

## 2. Pengguna & Peran

| Peran | Akses | Kebutuhan Utama |
| :--- | :--- | :--- |
| **Pengunjung Publik** (Siswa kelas, teman sekolah, orang luar) | `/`, `/siswa`, `/galeri`, `/galeri/[slug]`, `/confess`, `/confess/[id]` | Melihat profil siswa (termasuk foto aib), menjelajahi & mengunduh foto album, membaca/mengirim/membalas confess, dan mengunduh kartu confess. |
| **Admin Kelas** (Developer & Sie Dokumentasi — 2 hingga 4 akun setara) | `/admin/login`, `/admin/*` | Login via Supabase Auth, CRUD profil siswa, CRUD album & multi-upload foto, moderasi confess/reply, menyalakan/mematikan status confess, dan mengedit info beranda. |

---

## 3. Peta Halaman & Kebutuhan Fungsional

### 3.1 Beranda (`/`)
- **Hero Sampul Majalah:** Menampilkan nama kelas, angkatan/edisi, tagline singkat, dan foto utama satu kelas ukuran besar.
- **Ringkasan Kelas:** Nama wali kelas, jumlah total siswa (dinamis dari database), dan daftar pengurus inti kelas (Ketua, Wakil, Sekretaris, Bendahara).
- **Highlight Galeri:** Menampilkan 3–4 album terbaru dan pintasan khusus ke kategori **Arsip Aib**.
- **Pintasan Navigasi:** Tautan cepat ke `/siswa`, `/galeri`, dan `/confess`.

### 3.2 Profil Siswa (`/siswa`)
- **Pencarian Cepat:** Input pencarian *real-time* berdasarkan nama lengkap atau nama panggilan.
- **Urutan Default:** Terurut berdasarkan nomor absen (`absent_number` menaik).
- **Kartu Interaktif (Formal vs Aib):**
  - Kondisi normal: Menampilkan foto formal/rapi, nomor absen, nama lengkap, dan jabatan kelas (jika ada).
  - Interaksi *hover* (desktop) atau tombol toggle *Lihat Sisi Lain / Tap* (mobile): Foto berubah ke foto santai/aib (`candid_photo_url`), kartu miring tipis ala polaroid, dan menampilkan potongan *quote*/julukan dengan font tulisan tangan.
- **Modal Detail Siswa:** Saat kartu diklik, menampilkan kedua foto (bisa di-*switch*), nama lengkap, panggilan, tanggal lahir, jabatan, *quotes*, serta tautan langsung ke media sosial (Instagram/TikTok/lainnya).

### 3.3 Galeri & Album (`/galeri` & `/galeri/[slug]`)
- **Filter Kategori Album:** Tab filter untuk **Semua**, **Resmi**, **Acara**, **Random**, dan **Arsip Aib**.
- **Kartu Album:** Menampilkan *cover* bergaya tumpukan polaroid, judul album, tanggal kegiatan, kategori, dan jumlah foto di dalamnya.
- **Halaman Isi Album (`/galeri/[slug]`):**
  - Header berisi judul, tanggal, kategori, dan deskripsi singkat kegiatan.
  - Grid foto bergaya *masonry* responsif agar foto potrait dan landscape tetap proporsional.
  - Aksen visual *washi tape* khusus untuk album berkategori `aib`.
- **Lightbox Viewer:** Klik foto untuk tampilan layar penuh, navigasi sebelumnya/berikutnya (mendukung tombol panah keyboard & swipe mobile), *caption* foto, dan tombol **Download Foto**.

### 3.4 Confess Wall (`/confess` & `/confess/[id]`)
- **Banner Status:** Jika admin mematikan toggle `is_confess_open`, tombol tulis confess dinonaktifkan dengan pemberitahuan ramah, sementara pesan yang ada tetap bisa dibaca dan diunduh.
- **Filter & Pencarian:**
  - Cari berdasarkan tujuan (`To: ...`).
  - Tab filter: **Semua**, **Mau Hangus (Burn)**, dan **Paling Ramai** (urut jumlah balasan terbanyak).
- **Kartu Confess:** Menampilkan tujuan (`To:`), isi pesan, waktu kirim relatif, jumlah balasan, tombol **Reply**, tombol **Download Card**, dan *live countdown timer* (`HH:MM:SS`) untuk pesan mode *Burn*.
- **Modal Kirim Confess:**
  - Input `Untuk siapa` (maks. 50 karakter, default placeholder `"Semua"`).
  - Input isi pesan (maks. 400 karakter dengan penghitung karakter agar hasil download selalu rapi).
  - Pilihan durasi: **Permanen**, **Hangus 6 Jam**, atau **Hangus 24 Jam**.
  - Widget **Cloudflare Turnstile** (verifikasi anti-bot).
  - Catatan kecil bahwa badge **OP (Pengirim)** untuk membalas thread hanya aktif pada browser/perangkat yang sama.
- **Detail & Reply Thread (`/confess/[id]`):**
  - Menampilkan pesan lengkap, *countdown* (jika *burn*), daftar balasan kronologis, dan form tulis balasan (maks. 250 karakter + Turnstile).
  - **Badge OP Anonim:** Saat pengirim asli membuat confess, server menghasilkan `op_token` acak (hanya hash-nya yang disimpan di DB) dan menyimpannya di `localStorage` browser pengirim (key: `clever_op_tokens`). Saat pengirim asli membalas thread tersebut, server mencocokkan token dan memberi flag `is_op = true` sehingga muncul lencana **Pengirim (OP)** tanpa membuka identitas.
- **Modal Preview & Download Card:**
  - Pilihan rasio: **9:16 (IG Story)** atau **1:1 (IG Feed)**.
  - Pilihan 3 template visual: **Editorial Quote Card**, **Struk Belanja**, dan **Kertas Surat & Selotip**.
  - Pemilih balasan (*checklist*): User dapat memilih **0 hingga 3 balasan** untuk ikut dirender dalam satu frame kartu (default: 0 / tanpa balasan).
  - Stempel otomatis `[SAVED BEFORE BURNED • HH:MM]` jika confess bertipe *Burn After Reading*.
  - Tombol **Download PNG** (resolusi tajam, siap upload IG Story).

### 3.5 Dashboard Admin (`/admin/login` & `/admin/*`)
- **Autentikasi (`/admin/login`):** Form Email & Password terhubung Supabase Auth. Middleware otomatis mengalihkan pengunjung tanpa sesi valid dari `/admin/*` ke `/admin/login`.
- **Tab 1 — Kelola Siswa (`/admin/siswa`):**
  - Tabel daftar siswa dengan pencarian.
  - Tambah, edit, dan hapus profil siswa.
  - Upload foto formal & foto aib/santai (auto-compress WebP sebelum upload).
- **Tab 2 — Kelola Galeri & Album (`/admin/galeri`):**
  - Buat, edit, dan hapus album (judul, slug otomatis, kategori, tanggal, deskripsi, cover).
  - **Multi-Upload Foto:** Pilih banyak foto sekaligus, tampilan *progress bar* per file (kompresi WebP → upload Storage → insert DB), dukungan edit *caption*, dan tombol *Retry* jika ada file gagal.
  - Hapus foto satuan (sekaligus menghapus file dari Supabase Storage).
- **Tab 3 — Moderasi Confess (`/admin/confess`):**
  - Switch utama: **Buka / Tutup Pengiriman Confess (`is_confess_open`)**.
  - Daftar confess aktif (termasuk indikator *Burn* & sisa waktu) beserta tombol ekspansi balasan.
  - Hapus confess (otomatis menghapus semua reply-nya) atau hapus reply tertentu.
- **Tab 4 — Pengaturan Beranda (`/admin/settings`):**
  - Edit nama kelas, tagline, nama wali kelas, daftar pengurus inti, dan ganti foto Hero Beranda.

---

## 4. Aturan Keamanan, Proteksi Spam & Edge Cases

| Skenario | Perilaku yang Diharapkan |
| :--- | :--- |
| **Confess Burn habis waktunya saat sedang dilihat** | Timer menyentuh `00:00:00` → kartu menampilkan status *"Pesan ini telah hangus"*, tombol Reply & Download dinonaktifkan. Request API reply mengembalikan HTTP `410 Gone`. |
| **User mengirim kata kasar / SARA** | Server menolak dengan HTTP `400 Bad Request` dan pesan jelas agar user merevisi teks sebelum mengirim ulang. |
| **User spam kirim confess/reply berturut-turut** | Rate limit berbasis hash IP (+ fallback cookie sesi) memberlakukan jeda **90 detik** antar pengiriman; pelanggaran mengembalikan HTTP `429 Too Many Requests` beserta sisa detik tunggu. |
| **Admin mematikan confess saat user sedang mengetik** | API mengembalikan HTTP `403 Forbidden`; UI menampilkan notifikasi *"Pengiriman confess sedang ditutup sementara oleh admin"*. |
| **Multi-upload mengalami kegagalan parsial** | File yang sukses tetap tersimpan di album; file yang gagal ditandai merah dengan alasan error dan tombol **Coba Lagi** tanpa mengulang file yang sudah berhasil. |
| **Foto siswa belum punya foto aib (`candid_photo_url` null)** | Saat di-hover/tap, foto tetap memakai foto formal (tidak broken image), namun animasi miring tipis dan *quote* tulisan tangan tetap tampil. |
| **Browser HP (iOS Safari) mengekspor PNG** | Pipeline `html-to-image` melakukan *pre-warm* font dan memanggil render dengan `pixelRatio: 2` agar font Google (`Lora`/`Instrument Serif`, `Caveat`, `JetBrains Mono`) tampil utuh dan tidak blank. |

---

## 5. Kriteria Penerimaan (Definition of Done)

1. Seluruh rute publik dapat diakses tanpa login dan lulus uji responsif di layar mobile (`375px`) dan desktop (`1440px`).
2. Tidak ada query publik yang bisa memodifikasi tabel admin atau menampilkan confess yang `expires_at <= NOW()`.
3. Multi-upload 10 foto ukuran >3 MB menghasilkan file `.webp` berukuran `< 350 KB` di Supabase Storage.
4. Pengiriman confess tanpa token Turnstile valid atau melanggar filter kata kasar/cooldown ditolak di tingkat server.
5. Ketiga template *Download Card* menghasilkan file `.png` utuh tanpa teks terpotong di rasio 9:16 dan 1:1 (baik dengan 0 maupun 3 balasan terpilih).
