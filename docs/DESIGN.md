# Design System & UI Specification - Refined Warm Yearbook

**Konsep Visual:** Refined Warm Yearbook (Anti-Slop Evolution)  
**Design Read (`design-taste-frontend`):** *"Digital Yearbook, Candid Photo Archive & Anonymous Confess Hub for 34 high-school classmates and peers (XII PPLG - RPL 1 Cleverzie), with a tactile editorial-archive language, leaning toward CSS custom tokens + Tailwind v4 + restrained physical motion."*  
**Dial Configuration:** `DESIGN_VARIANCE: 7` | `MOTION_INTENSITY: 5` | `VISUAL_DENSITY: 4` (Halaman Publik). Halaman `/admin` dikecualikan secara eksplisit (*utilitarian workspace*).

---

## 1. Aturan Lantai Anti-Slop (Non-Negotiable Floor Rules)

Seluruh komponen dan teks halaman publik wajib mematuhi aturan lantai gabungan **Hallmark** & **Design-Taste**:

1. **Token-Locked Styling:** Setiap warna dan keluarga font wajib dipanggil lewat variabel tema di `:root` / `@theme inline`. Dilarang menulis hex mentah atau nama font di luar blok token, serta dilarang memakai hitam murni (`#000000`) atau putih murni (`#FFFFFF`) pada permukaan halaman publik.
2. **Satu Aksen Terkunci (Color Consistency Lock):** Hanya ada **1 warna aksen utama** di seluruh halaman publik (`--color-accent` Archival Vermilion `#B83822`, rasio kontras `5.42:1` dengan `#FAF7F2`, lulus WCAG AA). Tidak ada pencampuran aksen hijau/biru/ungu tambahan.
3. **Maksimal 3 Keluarga Font:** Display (`Newsreader`), Body/UI (`Plus Jakarta Sans`), dan Outlier angka/struk (`JetBrains Mono`). Dilarang menggunakan `Instrument Serif`, `Fraunces`, atau `Inter` di halaman publik.
4. **Larangan Mutlak Eyebrow Kapital & Em-Dash:**
   - **Nol karakter em-dash (`—`) maupun en-dash pemisah (`–`)** di seluruh teks UI, seed, caption, kutipan, maupun template kartu. Gunakan tanda hubung biasa (`-`), koma, titik dua, atau kalimat terpisah.
   - **Nol *tracked-caps eyebrow*** (label huruf besar renggang berukuran kecil di atas judul) dan **nol rantai titik tengah (`A • B • C`)**. Semua label kecil, kategori, *table head*, dan navigasi ditulis dalam `Plus Jakarta Sans` *sentence case* tanpa tambahan `letter-spacing`.
   - **Nol pencampuran 1 kata miring di tengah judul tegak** (Hallmark Gate 38i). Judul diset satu gaya utuh; jika sebuah elemen menggunakan `Newsreader Italic` dengan huruf berekor (`y g j p q`), wajib memakai minimal `leading-[1.12] pb-1` agar ekor huruf tidak terpotong.
5. **Disiplin Motion & Aksesibilitas:**
   - Dilarang memakai `transition-all` atau menganimasikan `width`, `height`, `top`, `left`. Animasikan hanya `transform` dan `opacity`.
   - Seluruh efek transisi/rotasi wajib memiliki fallback `@media (prefers-reduced-motion: reduce)` dan konten tetap tampil penuh saat JavaScript mati (tidak ada `opacity-0` permanen di kondisi awal).
   - Setiap elemen interaktif wajib memiliki `:focus-visible` instan (`outline: 2px solid var(--color-accent); outline-offset: 2px`).
   - Pasang `overflow-x: clip` pada `html` dan `body` (dilarang `100vw`).
6. **Satu Pustaka Ikon:** Gunakan **`@phosphor-icons/react`** (`weight="regular"`) secara konsisten di seluruh proyek. Dilarang mencampur dengan `lucide-react` atau menggambar ikon SVG manual maupun memakai emoji sebagai pengganti ikon UI.

---

## 2. Design Tokens

### 2.1 Palet Warna (Terkalibrasi Kontras WCAG AA)

| Token CSS | Nilai | Peran & Kontras |
| :--- | :--- | :--- |
| `--color-paper` | `#F4EFE6` | Latar kertas katun hangat seluruh halaman publik. |
| `--color-surface` | `#FAF7F2` | Permukaan bingkai polaroid, kartu siswa, kartu confess, dan modal (off-white hangat, bukan `#FFFFFF`). |
| `--color-subtle` | `#EAE2D3` | Sumur permukaan sekunder (*well*), pill filter pasif, skeleton shimmer, dan bayangan kertas tegas. |
| `--color-ink` | `#1F1C1A` | Tinta utama & judul (`>13:1` AAA terhadap `--color-paper`). |
| `--color-ink-muted` | `#5C554F` | Subjudul, tanggal, keterangan sekunder (`5.5:1` AA terhadap `--color-paper` & `--color-surface`). |
| `--color-hairline` | `#D8CFC0` | Garis pemisah tipis (`1px`) ala kolofon buku tahunan & tepi bingkai. |
| `--color-accent` | `#B83822` | **Satu-satunya warna aksen utama** (CTA utama, garis aktif, stempel & countdown *Burn*). |
| `--color-accent-hover` | `#992B18` | State `:hover` pada tombol utama. |
| `--color-accent-ink` | `#FAF7F2` | Teks di atas tombol `--color-accent` (`5.42:1` WCAG AA). |
| `--color-accent-soft` | `#FDF3F1` | Permukaan lembut khusus kartu confess bertipe *Burn After Reading*. |
| `--tape-tint` | `rgba(234, 226, 211, 0.82)` | Selotip kertas (*washi tape*) semi-transparan untuk kategori aib & template catatan. |

**Konfigurasi `src/app/globals.css` (Tailwind v4):**
```css
:root {
  --color-paper: #F4EFE6;
  --color-surface: #FAF7F2;
  --color-subtle: #EAE2D3;
  --color-ink: #1F1C1A;
  --color-ink-muted: #5C554F;
  --color-hairline: #D8CFC0;
  --color-accent: #B83822;
  --color-accent-hover: #992B18;
  --color-accent-ink: #FAF7F2;
  --color-accent-soft: #FDF3F1;
  --tape-tint: rgba(234, 226, 211, 0.82);
}

@theme inline {
  --color-paper: var(--color-paper);
  --color-surface: var(--color-surface);
  --color-subtle: var(--color-subtle);
  --color-ink: var(--color-ink);
  --color-ink-muted: var(--color-ink-muted);
  --color-hairline: var(--color-hairline);
  --color-accent: var(--color-accent);
  --color-accent-hover: var(--color-accent-hover);
  --color-accent-ink: var(--color-accent-ink);
  --color-accent-soft: var(--color-accent-soft);

  --font-serif: var(--font-newsreader), Georgia, serif;
  --font-sans: var(--font-plus-jakarta), system-ui, sans-serif;
  --font-mono: var(--font-jetbrains-mono), ui-monospace, monospace;
}

html,
body {
  overflow-x: clip;
  background-color: var(--color-paper);
  color: var(--color-ink);
}
```

### 2.2 Tipografi (`next/font/google` - Maksimal 3 Keluarga)

| Peran | Keluarga Font | Weight & Style | Aturan Pemakaian Ketat |
| :--- | :--- | :--- | :--- |
| **Display & Editorial** | `Newsreader` | `400`, `500` (Roman & True `italic`, `opsz`) | Judul hero & seksi (Roman utuh), nama lengkap siswa, kutipan santai saat hover polaroid (`italic`), sapaan `Untuk:` pada kartu confess & template surat. |
| **Body, Label & UI** | `Plus Jakarta Sans` | `400`, `500`, `600`, `700` | Navigasi, paragraf (min. `16px`, `max-w-[65ch]`), seluruh label/kategori/tag (*sentence case*, untracked), isi confess, tombol, dan seluruh teks `/admin`. |
| **Tabular Numerals & Receipt** | `JetBrains Mono` | `400`, `500` (`tabular-nums`) | **Khusus angka & struk:** nomor absen (`#01`), hitungan mundur *Burn* (`05:42:19`), angka arsip, dan keseluruhan teks template *Struk Belanja*. Tidak boleh dipakai untuk label teks biasa. |

### 2.3 Tekstur, Sudut & Elevasi
- **Paper Grain Overlay:** Elemen `fixed inset-0 z-40 pointer-events-none` dengan SVG fractal noise opacity `0.028` (tidak pernah dipasang pada elemen yang ikut di-scroll agar FPS mobile tetap 60fps).
- **Shape Consistency Lock:**
  - Bingkai foto, polaroid, dan kartu editorial: `rounded-[4px]` (`rounded-sm`).
  - Modal dialog: `rounded-xl` (`12px`).
  - Tombol & tab filter: `rounded-lg` (`8px`) konsisten di seluruh situs, tinggi kontrol publik `44px` (`h-11`) untuk target sentuh nyaman.
- **Bayangan Hangat:** `0 8px 22px -10px rgba(31, 28, 26, 0.14)` dengan tint tinta hangat.

---

## 3. Navigasi & Spesifikasi per Halaman (Publik)

### 3.1 Chrome Global (Navbar & Footer)
- **Header Satu Baris (`h-16` / `64px`):**
  - Kiri: Wordmark `Newsreader` (`Cleverzie '27`) dengan garis bawah `border-hairline`.
  - Kanan (Desktop): 4 tautan *sentence case* (`Beranda`, `Siswa`, `Galeri`, `Confess`) + 1 tombol aksi kontekstual (`Tulis Confess`) dengan teks satu baris (`whitespace-nowrap`).
  - Mobile (`< 768px`): Wordmark di atas + *bottom navigation bar* 4 tab berlapis `bg-surface/95 backdrop-blur-md border-t border-hairline` agar mudah dijangkau ibu jari.
- **Container Terpusat:** `max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10` (menjaga lebar baca tetap terkendali di monitor `1920px`).
- **Footer Kolofon:** Garis atas tegas `2px` (`border-ink/80`), menampilkan kolofon buku tahunan (*Cleverzie, angkatan 2026/2027*), tautan Instagram kelas (jika diisi), kredit foto (jika ada stand-in), dan tautan kecil `Pengurus` menuju `/admin`.

### 3.2 Beranda (`/`) - 4 Keluarga Layout Berbeda
1. **Hero Stage Split (`min-h-[calc(100dvh-4rem)]`, wajib muat utuh di `1280x800`):**
   - Grid 12 kolom (`grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center`), padding atas maks. `pt-8 lg:pt-12`.
   - **Kolom 1-5 (Teks - maks. 3 blok teks sebelum tombol):**
     - Baris masthead berbatas garis bawah tipis: `XII PPLG - RPL 1` di kiri dan `Edisi 2026/2027` di kanan (*sentence case*, `Plus Jakarta Sans` `14px`).
     - Judul `Newsreader` 1-2 baris (`text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-[1.02]`).
     - Satu kalimat deskripsi kelas (maks. 20 kata, `text-base sm:text-lg text-ink-muted`).
     - Aksi: Tombol utama `Jelajahi Siswa` (`bg-accent text-accent-ink`) + tautan bergaris bawah `Buka Confess`.
   - **Kolom 6-12 (Visual Utama):** Bingkai foto kelas satu angkatan (`aspect-[4/3]` atau `aspect-[3/2]`, `bg-surface p-3 pb-8 border border-hairline`) menggunakan `next/image` dengan `priority` dan `<figcaption>` *sentence case* di tepi bawah bingkai (atau slot stand-in rapi jika foto belum diunggah).
2. **Editorial Colophon Ledger (Menggantikan 3 Kartu Seragam):**
   - Pemisah `border-t-2 border-ink` dengan layout asimetris `lg:grid-cols-12`: kolom 1-4 memuat Wali Kelas & catatan edisi; kolom 5-9 memuat daftar Pengurus Inti dalam baris berbatas `border-hairline`; kolom 10-12 memuat angka arsip riil (`JetBrains Mono` ukuran besar untuk total siswa & total album yang tersimpan di DB).
3. **Sorotan Galeri & Pintasan Arsip Aib:**
   - Susunan asimetris 1 album utama berukuran besar di sisi kiri + daftar album terbaru & kartu aksen khusus `Arsip Aib` di sisi kanan (dengan selotip kertas miring).
4. **Pita Confess Terkini:**
   - Seksi penutup berlatar `bg-subtle` yang menampilkan 1-2 cuplikan confess aktif nyata dari DB (atau ajakan menulis confess pertama bila masih kosong) beserta tombol menuju `/confess`.

### 3.3 Profil Siswa (`/siswa`)
- **Header & Pencarian:** Judul halaman `Newsreader` + kolom pencarian dengan `<label>` jelas di atas input (`Cari nama lengkap atau panggilan`), tinggi `44px`, border tegas `border-hairline`.
- **Grid Kartu Polaroid:** `grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-7` (menggunakan `minmax(0, 1fr)`).
- **Anatomi Kartu (`StudentCard`):**
  - Bingkai `bg-surface p-2.5 pb-4 border border-hairline rounded-sm` dengan transisi khusus `transition-[transform,box-shadow] duration-300 ease-out`.
  - Rasio foto `aspect-[3/4]` dengan `object-cover`. Nomor absen `#01` (`JetBrains Mono` `12px`) diletakkan rapi di baris bawah bersama nama (bukan *pill* menumpuk di atas wajah).
  - **Interaksi Formal ke Sisi Lain (Aib):**
    - Desktop (`:hover` / `:focus-within`): Bingkai miring halus (`rotate-1` genap / `-rotate-1` ganjil, nonaktif saat `prefers-reduced-motion`), gambar `candid_photo_url` melakukan crossfade `opacity-0 -> opacity-100`, dan kutipan siswa tampil dalam `Newsreader Italic` (`leading-[1.15] pb-1`).
    - Mobile: Tombol ikon `@phosphor-icons/react` (`Sparkle` / `ArrowsClockwise`) untuk membalik foto tanpa mengganggu scroll, serta klik kartu membuka `StudentDetailModal` lengkap dengan sakelar **Foto Formal / Sisi Lain**.

### 3.4 Galeri & Album (`/galeri` & `/galeri/[slug]`)
- **Filter Kategori:** Baris tombol tab *sentence case* (`Semua`, `Resmi`, `Acara`, `Random`, `Arsip Aib`).
- **Kartu Album:** Efek 2 bingkai bayangan kertas di belakang sampul utama (`bg-surface border border-hairline`).
- **Isi Album (`/galeri/[slug]`):**
  - **Balanced Masonry Grid:** Array foto dibagi secara deterministik (`index % cols`) ke 2 kolom (mobile/tablet) dan 3 kolom (desktop) agar urutan baca kiri-ke-kanan selaras dengan indeks Lightbox.
  - Jika `album.category === 'aib'`, setiap bingkai foto memiliki aksen SVG *washi tape* (`aria-hidden="true"`, warna `--tape-tint`) di tepi atas tengah.
- **Lightbox Modal:** Latar gelap hangat (`rgba(24, 20, 18, 0.94)`), mendukung `ArrowLeft`, `ArrowRight`, `Escape`, menampilkan caption di bawah foto, serta tombol **Unduh Foto**.

### 3.5 Confess Wall (`/confess` & `/confess/[id]`)
- **Toolbar:** Input pencarian tujuan (`Cari nama tujuan...`), tab filter (`Semua`, `Mau Hangus`, `Paling Ramai`), dan tombol utama `Tulis Confess`.
- **Kartu Confess Normal:** Permukaan `bg-surface`, border `border-hairline`, sapaan `Untuk: [Nama]` (`Newsreader Italic` warna `--color-ink`), waktu relatif (`Plus Jakarta Sans` `13px`), isi pesan, serta baris aksi (`Balas` + `Unduh Kartu`).
- **Kartu Confess Mode Burn:**
  - Latar `bg-accent-soft` (`#FDF3F1`) dengan border `border-accent/40`.
  - Indikator waktu mundur memakai ikon `Fire` (`@phosphor-icons/react`) + angka `JetBrains Mono` (`tabular-nums`) berwarna `--color-accent`.
- **Thread Balasan (`/confess/[id]`):**
  - Garis penghubung kiri `border-l border-hairline pl-4`.
  - Jika `reply.is_op === true`, tampilkan lencana *sentence case* `Pengirim asli` (`bg-ink text-surface text-xs font-medium px-2 py-0.5 rounded-sm`).

---

## 4. Spesifikasi 3 Template Download Card (`html-to-image`)

Render dijalankan pada kontainer ekspor berdimensi logis tetap dengan `pixelRatio: 2` (setelah `await document.fonts.ready` + 1x *warm-up render*):
- **Rasio 9:16 (IG Story):** `540 x 960 px` -> hasil akhir **`1080 x 1920 px`**.
- **Rasio 1:1 (IG Feed):** `540 x 540 px` -> hasil akhir **`1080 x 1080 px`**.

1. **Template 1 - Editorial Quote Card (Buku Tahunan)**
   - **Latar:** `#F4EFE6` dengan bingkai garis ganda tipis (`16px` inset).
   - **Header:** Teks `Plus Jakarta Sans` *sentence case* di kiri (`Arsip Cleverzie`) dan tanggal di kanan.
   - **Konten Utama:** `Untuk: [Nama]` (`Newsreader Italic` warna `#B83822`), diikuti isi pesan dengan `Newsreader` ukuran adaptif (otomatis mengecil rapi bila panjang mendekati 400 karakter atau pada rasio `1:1`).
   - **Area Balasan (0-3 terpilih):** Dipisahkan garis tipis `Balasan pilihan`, menandai `Pengirim asli` bila `is_op`.
2. **Template 2 - Struk Belanja (Analog Thermal Receipt)**
   - **Latar:** Kanvas luar `#EAE2D3`, di tengahnya kertas struk `#FAF7F2` dengan tepi gerigi SVG (`aria-hidden="true"`) di atas dan bawah.
   - **Tipografi:** 100% `JetBrains Mono` berwarna `#1F1C1A` (sesuai sifat material struk).
   - **Struktur:** Header toko kelas, nomor struk deterministik dari ID, baris `Untuk` & `Tipe`, pesan utama, daftar 0-3 balasan, baris `Total kenangan: tak ternilai`, dan grafis **Barcode SVG** deterministik.
3. **Template 3 - Kertas Catatan & Selotip (Scrapbook Lined Note)**
   - **Latar:** `#EAE2D3` dengan lembaran kertas `#FAF7F2` bergaris buku tulis (`repeating-linear-gradient`) dan dua potong SVG *washi tape* di sudut atas.
   - **Tipografi:** Sapaan `Untuk: [Nama]` memakai `Newsreader Italic` besar (`leading-[1.15] pb-1`), isi pesan memakai `Plus Jakarta Sans` yang jernih, dan 0-3 balasan tampil sebagai catatan tempel kecil di bawahnya.

**Stempel Khusus Mode Burn (Otomatis untuk `is_burn === true`):**
Kotak ber-border ganda merah `#B83822`, miring `-10deg` di sudut kanan atas kartu:
```text
[ DISIMPAN SEBELUM HANGUS ]
Pukul 14:32 WIB
```

---

## 5. Gaya Visual Dashboard Admin (`/admin`)

Halaman `/admin` dirancang sebagai ruang kerja fungsional murni tanpa tekstur kertas atau rotasi elemen:
- Latar `#F8F7F5`, permukaan kartu `#FFFFFF`, border `#E5E2DC`, font 100% `Plus Jakarta Sans` + `JetBrains Mono` khusus angka/ukuran file, dan ikon `@phosphor-icons/react`.
- Sidebar tetap di desktop (drawer di mobile) berisi 4 menu: `Siswa`, `Galeri & Album`, `Moderasi Confess`, `Pengaturan Web`, ditambah tautan `Lihat Web Publik` dan tombol `Keluar`.
