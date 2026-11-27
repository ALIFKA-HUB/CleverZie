# Product Requirements Document (PRD) - CleverZie Digital Yearbook

**Versi:** 2.0 (Upgraded via Karpathy, Design-Taste & Hallmark Audit)  
**Tanggal:** 27 November 2026  
**Target Kelas Default:** XII PPLG - RPL 1 (Cleverzie, 34 Siswa, Angkatan 2026/2027 - dapat diubah dari `/admin`)

---

## 1. Visi & Tujuan Produk

Membangun website kelas yang berfungsi sebagai **Digital Yearbook, Galeri Momen, dan Arsip Kenangan (termasuk arsip foto aib)** yang dapat diakses publik secara bebas, dilengkapi fitur interaktif **Confess Wall** agar website tetap hidup dan sering dikunjungi ulang.

### Tujuan Utama (Goals)
- Menyediakan katalog profil 34 siswa yang rapi sekaligus menghibur lewat kontras foto formal dan foto santai/aib.
- Mengarsipkan foto kegiatan bersama dan momen kocak kelas dalam album terstruktur yang ringan dimuat di HP.
- Menghadirkan ruang *confess* anonim yang seru dengan mekanisme urgensi (*Burn After Reading*), diskusi singkat (*Reply Thread* + lencana **OP**), dan hasil *Download Card* tajam siap bagikan ke Instagram Story.
- Memungkinkan pengurus kelas (multi-admin) memperbarui profil siswa, mengunggah album foto secara massal, dan memoderasi confess tanpa menyentuh kode.

### Bukan Tujuan (Non-Goals)
- **Tidak ada gerbang passcode atau login siswa** di halaman publik.
- **Tidak ada halaman registrasi admin publik (`/register`)** maupun manajemen *role* bertingkat (Super Admin vs Editor).
- **Tidak ada sistem antrean approval manual** sebelum confess tayang.
- **Tidak ada fitur upload foto oleh pengunjung publik** (upload galeri khusus lewat `/admin`).

### Anti-Goals (Kondisi Gagal Meski Secara Teknis Berjalan)
- Tampilan publik terlihat seperti template AI generik (font klise, warna kontras gagal WCAG AA, *eyebrow* kapital renggang di tiap seksi, atau teks Hero terpotong melebihi tinggi layar laptop `1280x800`).
- Satu kelas gagal kirim confess bersamaan (`429 Too Many Requests` massal) gara-gara berbagi 1 IP publik di Wi-Fi sekolah atau hotspot teman.
- Kolom sensitif `op_token_hash` bocor saat seseorang mengakses REST API Supabase dengan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Galeri lemot atau kuota storage 1 GB cepat habis karena foto mentah tidak dikompresi ke `.webp`.
- Hasil *Download Card* confess pecah, teks meluber, atau font custom hilang saat diunduh dari browser HP (Safari iOS / Chrome Android).
- Pesan *Burn After Reading* yang sudah melewati `expires_at` masih tampil di feed atau masih bisa dibalas lewat API.

---

## 2. Pengguna & Peran

| Peran | Akses | Kebutuhan Utama |
| :--- | :--- | :--- |
| **Pengunjung Publik** (Siswa kelas, teman sekolah, pengunjung luar) | `/`, `/siswa`, `/galeri`, `/galeri/[slug]`, `/confess`, `/confess/[id]` | Melihat profil siswa (formal vs aib), menjelajahi & mengunduh foto album, membaca/mengirim/membalas confess secara lancar di jaringan sekolah, dan mengunduh kartu confess. |
| **Admin Kelas** (Developer & Sie Dokumentasi - 2 hingga 4 akun setara) | `/admin/login`, `/admin/*` | Login via Supabase Auth, CRUD profil siswa, CRUD album & multi-upload foto, moderasi confess/reply, menyalakan/mematikan status confess, dan mengedit info beranda. |

---

## 3. Peta Halaman & Kebutuhan Fungsional

### 3.1 Beranda (`/`)
- **Asymmetric Stage Split Hero (`min-h-[100dvh]`):** Kolom kiri menampilkan edisi buku tahunan dalam *sentence case*, judul kelas maksimal 2 baris, satu kalimat ringkas (maks. 20 kata), dan aksi utama (`Jelajahi Siswa` + tautan sekunder `Buka Confess`); kolom kanan menampilkan bingkai foto kelas utama dengan titik fokus utuh tanpa perlu scroll di layar `1280x800`.
- **Editorial Colophon Ledger:** Susunan asimetris (bukan 3 kartu seragam) yang memuat nama wali kelas, daftar pengurus inti kelas (Ketua, Wakil, Sekretaris, Bendahara), dan angka arsip riil dari database.
- **Highlight Galeri:** Menampilkan 3-4 album terbaru dan pintasan langsung ke kategori **Arsip Aib**.
- **Pintasan Confess:** Cuplikan status ruang confess aktif beserta jumlah pesan *Burn* yang sedang berjalan (hanya tampil jika ada data nyata).

### 3.2 Profil Siswa (`/siswa`)
- **Pencarian Cepat:** Input pencarian *real-time* berdasarkan nama lengkap atau nama panggilan.
- **Urutan Default:** Terurut berdasarkan nomor absen (`absent_number` menaik).
- **Kartu Polaroid Interaktif (Formal vs Aib):**
  - Kondisi normal: Menampilkan foto formal/rapi (`aspect-[3/4]`), nomor absen tabular (`#01`), nama lengkap, dan jabatan kelas (jika ada).
  - Interaksi *hover* (desktop) atau tombol toggle *Lihat Sisi Lain* (mobile): Foto bertransisi halus (`opacity` saja) ke foto santai/aib (`candid_photo_url`), bingkai miring tipis (`rotate-1` / `-rotate-1`, dinonaktifkan otomatis jika `prefers-reduced-motion: reduce`), dan memunculkan kutipan singkat dengan `Newsreader Italic`.
- **Modal Detail Siswa:** Saat kartu diklik, menampilkan kedua foto (bisa di-*switch* Formal / Sisi Lain), nama lengkap, panggilan, tanggal lahir, jabatan, kutipan, serta tautan ke media sosial (Instagram/TikTok/lainnya).

### 3.3 Galeri & Album (`/galeri` & `/galeri/[slug]`)
- **Filter Kategori Album:** Filter *sentence case* untuk **Semua**, **Resmi**, **Acara**, **Random**, dan **Arsip Aib**.
- **Kartu Album:** Menampilkan *cover* bergaya tumpukan lembaran foto, judul album, tanggal kegiatan, kategori, dan jumlah foto.
- **Halaman Isi Album (`/galeri/[slug]`):**
  - Header berisi judul, tanggal, kategori, dan deskripsi singkat kegiatan.
  - **Balanced Masonry Grid:** Foto didistribusikan secara deterministik kiri-ke-kanan ke dalam kolom responsif agar foto potrait dan landscape proporsional **sekaligus** urutan visual cocok 100% dengan urutan navigasi Lightbox.
  - Aksen visual *washi tape* khusus untuk album berkategori `aib`.
- **Lightbox Viewer:** Klik foto untuk tampilan layar penuh, navigasi sebelumnya/berikutnya (mendukung tombol panah keyboard & tombol layar), *caption* foto, dan tombol **Unduh Foto**.

### 3.4 Confess Wall (`/confess` & `/confess/[id]`)
- **Banner Status:** Jika admin mematikan toggle `is_confess_open`, tombol tulis confess dinonaktifkan dengan pemberitahuan jelas, sementara pesan yang ada tetap bisa dibaca dan diunduh.
- **Filter & Pencarian:**
  - Cari berdasarkan nama tujuan (`Untuk: ...`).
  - Filter: **Semua**, **Mau Hangus**, dan **Paling Ramai** (urut jumlah balasan terbanyak).
- **Kartu Confess:** Menampilkan tujuan (`Untuk:`), isi pesan, waktu kirim relatif, jumlah balasan, tombol **Balas**, tombol **Unduh Kartu**, dan *live countdown timer* (`HH:MM:SS`) untuk pesan mode *Burn*.
- **Modal Kirim Confess:**
  - Input `Untuk siapa` (maks. 50 karakter, default `"Semua"`).
  - Input isi pesan (3-400 karakter dengan penghitung karakter agar hasil unduhan kartu selalu proporsional).
  - Pilihan durasi: **Permanen**, **Hangus 6 Jam**, atau **Hangus 24 Jam**.
  - Proteksi **Cloudflare Turnstile** (mode *Managed/Invisible* agar minim gesekan).
  - Catatan ringkas bahwa lencana **Pengirim (OP)** saat membalas hanya aktif pada browser/perangkat yang sama.
- **Detail & Reply Thread (`/confess/[id]`):**
  - Menampilkan pesan lengkap, *countdown* (jika *burn*), daftar balasan kronologis, dan form tulis balasan (1-250 karakter + Turnstile Invisible/Managed).
  - **Lencana OP Anonim:** Saat pengirim asli membuat confess, server menghasilkan `op_token` acak (hanya hash SHA-256 yang disimpan di DB) dan menyimpannya di `localStorage` browser pengirim (`clever_op_tokens`). Saat pengirim asli membalas thread tersebut, server mencocokkan token secara *constant-time* dan memberi flag `is_op = true` sehingga muncul penanda **Pengirim (OP)** tanpa membuka identitas.
- **Modal Preview & Download Card:**
  - Pilihan rasio: **9:16 (IG Story - 1080x1920)** atau **1:1 (IG Feed - 1080x1080)**.
  - Pilihan 3 template visual yang memakai sistem 3 font proyek secara konsisten: **Editorial Quote Card**, **Struk Belanja**, dan **Kertas Catatan & Selotip**.
  - Pemilih balasan (*checklist*): User dapat memilih **0 hingga 3 balasan** untuk ikut dirender dalam satu frame kartu (default: 0).
  - Stempel otomatis `[SAVED BEFORE BURNED - HH:MM WIB]` jika confess bertipe *Burn After Reading*.
  - Tombol **Unduh PNG** (resolusi tajam `pixelRatio: 2`).

### 3.5 Dashboard Admin (`/admin/login` & `/admin/*`)
- **Autentikasi (`/admin/login`):** Form Email & Password terhubung Supabase Auth. Middleware otomatis mengalihkan pengunjung tanpa sesi valid dari `/admin/*` ke `/admin/login`.
- **Menu 1 - Kelola Siswa (`/admin/siswa`):**
  - Tabel daftar siswa dengan pencarian.
  - Tambah, edit, dan hapus profil siswa.
  - Upload foto formal & foto aib/santai (auto-compress WebP sebelum upload).
- **Menu 2 - Kelola Galeri & Album (`/admin/galeri`):**
  - Buat, edit, dan hapus album (judul, slug otomatis, kategori, tanggal, deskripsi, cover).
  - **Multi-Upload Foto:** Pilih banyak foto sekaligus, antrean paralel terukur (*concurrency = 3*), tampilan progres per file (kompresi WebP -> upload Storage -> insert DB), edit *caption*, dan tombol *Coba Lagi* untuk file yang gagal.
  - Hapus foto satuan (sekaligus menghapus objek dari Supabase Storage).
- **Menu 3 - Moderasi Confess (`/admin/confess`):**
  - Switch utama: **Buka / Tutup Pengiriman Confess (`is_confess_open`)**.
  - Daftar confess (termasuk indikator *Burn* & sisa waktu) beserta ekspansi balasan.
  - Hapus confess (otomatis menghapus semua balasannya) atau hapus balasan tertentu.
- **Menu 4 - Pengaturan Beranda (`/admin/settings`):**
  - Edit nama kelas, edisi, tagline, nama wali kelas, daftar pengurus inti, tautan Instagram kelas, dan ganti foto Hero Beranda.

---

## 4. Strategi Material Awal, Keamanan & Edge Cases

| Skenario | Perilaku Sistem |
| :--- | :--- |
| **Data 34 siswa & foto asli belum lengkap saat development** | Database dilengkapi *seed* sampel berlabel jelas (tanpa mengarang klaim palsu) dan komponen foto mendukung *stand-in slot* rapi yang siap ditimpa kapan saja oleh pengurus lewat `/admin`. |
| **Satu kelas (34 siswa) memakai Wi-Fi sekolah / hotspot yang sama** | **Hybrid Rate-Limit**: Cooldown personal (90 detik confess, 25 detik reply) diikat pada cookie browser terenkripsi/bertanda tangan (`cz_cid`), sedangkan hash IP memakai kuota *burst* longgar (maks. 10 confess / 90 detik per IP). Siswa lain tetap lancar mengirim tanpa terkena blokir salah sasaran. |
| **Confess Burn habis waktunya saat sedang dibuka** | Timer menyentuh `00:00:00` -> kartu menampilkan status *"Pesan ini telah hangus"*, tombol Balas & Unduh dinonaktifkan. Request API balasan mengembalikan HTTP `410 Gone`. |
| **User mengirim kata kasar / SARA (termasuk leetspeak/titik)** | Server menormalisasi teks dan menolak dengan HTTP `400 Bad Request` beserta pesan jelas untuk merevisi kalimat. |
| **Admin mematikan confess saat pengunjung sedang mengetik** | API mengembalikan HTTP `403 Forbidden`; UI menampilkan pesan *"Pengiriman confess sedang ditutup sementara oleh admin"*. |
| **Multi-upload mengalami kegagalan sebagian** | File yang sukses tetap tersimpan di album; file yang gagal ditandai jelas dengan alasan error dan tombol **Coba Lagi** khusus untuk item gagal tersebut. |
| **Siswa belum punya foto aib (`candid_photo_url` kosong)** | Saat di-hover/tap, kartu tetap menampilkan foto formal tanpa *broken image*, sementara kutipan `Newsreader Italic` tetap muncul. |
| **Browser HP (iOS Safari) mengekspor PNG** | Pipeline `html-to-image` menunggu `document.fonts.ready` (hanya 3 font proyek sehingga cepat siap) dan menjalankan 1x *warm-up render* sebelum menghasilkan PNG `pixelRatio: 2`. |

---

## 5. Kriteria Penerimaan (Definition of Done)

1. Seluruh rute publik dapat diakses tanpa login, bebas horizontal scroll dari lebar `320px` hingga `1920px`, dan Hero Beranda muat utuh di `1280x800` tanpa scroll.
2. Query langsung menggunakan `anon` key ke `/rest/v1/confesses?select=op_token_hash` ditolak oleh PostgreSQL (`permission denied`), dan confess yang `expires_at <= NOW()` tidak pernah muncul di feed maupun menerima reply (`410 Gone`).
3. Dua perangkat berbeda di balik 1 IP yang sama dapat mengirim confess secara berurutan tanpa memicu `429`, sementara perangkat yang sama ditahan selama 90 detik.
4. Multi-upload 10 foto ukuran > 3 MB menghasilkan file `.webp` berukuran `< 350 KB` di bucket `class-media`.
5. Ketiga template *Download Card* menghasilkan file `.png` tajam (`1080x1920` dan `1080x1080`) tanpa teks terpotong maupun kehilangan font di rasio 9:16 dan 1:1 (dengan 0 hingga 3 balasan terpilih).
6. Seluruh kode publik lulus pemeriksaan disiplin anti-slop: kontras tombol >= 4.5:1 (WCAG AA), 0 karakter em-dash (`—`), 0 `transition-all`, mendukung `prefers-reduced-motion: reduce`, dan hanya memakai 1 pustaka ikon (`@phosphor-icons/react`).
