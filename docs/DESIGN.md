# Design System & UI Specification — Warm Editorial Scrapbook

**Konsep Visual:** Warm Editorial Scrapbook  
**Prinsip Utama:** *Struktur dan keterbacaan mengikuti Editorial Yearbook (rapi, lega, berkelas); atmosfer, warna, tekstur, dan detail interaksi mengikuti Analog Scrapbook (hangat, personal, penuh kenangan).*

---

## 1. Design Tokens

### 1.1 Palet Warna

| Token | Hex | Kegunaan |
| :--- | :--- | :--- |
| `--bg-paper` | `#F6F2EA` | Background utama seluruh halaman publik (Warm Paper). |
| `--bg-surface` | `#FFFDF9` | Permukaan kartu siswa, bingkai polaroid, kartu confess, modal. |
| `--bg-subtle` | `#ECE5D8` | Chip filter tidak aktif, background skeleton loading, input sekunder. |
| `--ink-primary` | `#231F1D` | Teks utama & judul (Espresso Ink — lebih lembut dari hitam pekat). |
| `--ink-secondary` | `#635B55` | Subjudul, metadata tanggal, label sekunder. |
| `--border-hairline` | `#DDD5C7` | Garis pemisah tipis ala majalah & border kartu. |
| `--accent-terracotta` | `#C86D51` | Tombol CTA utama, status aktif, aksen hangat. |
| `--accent-terracotta-hover` | `#B25B40` | Hover state tombol CTA utama. |
| `--accent-sage` | `#5E7461` | Badge kategori resmi/acara, aksen sekunder (pengikat halus dengan identitas kelas). |
| `--accent-burn` | `#C94A38` | Timer mundur, badge, border, dan stempel merah mode *Burn After Reading*. |
| `--tape-tint` | `rgba(235, 224, 198, 0.78)` | Warna grafis *washi tape* (selotip kertas semi-transparan). |

**Konfigurasi Tailwind (`app/globals.css`):**
```css
@theme inline {
  --color-paper: #F6F2EA;
  --color-surface: #FFFDF9;
  --color-subtle: #ECE5D8;
  --color-ink: #231F1D;
  --color-ink-muted: #635B55;
  --color-hairline: #DDD5C7;
  --color-terracotta: #C86D51;
  --color-terracotta-dark: #B25B40;
  --color-sage: #5E7461;
  --color-burn: #C94A38;

  --font-serif: var(--font-instrument-serif), Georgia, serif;
  --font-sans: var(--font-plus-jakarta), system-ui, sans-serif;
  --font-hand: var(--font-caveat), cursive;
  --font-mono: var(--font-jetbrains-mono), monospace;
}
```

### 1.2 Tipografi (`next/font/google`)

| Peran | Font | Weight | Pemakaian |
| :--- | :--- | :--- | :--- |
| **Display & Heading** | `Instrument Serif` (alternatif: `Lora`) | 400 / Italic | Judul hero beranda, heading halaman, nama siswa di modal, kutipan utama Quote Card. |
| **Body & UI** | `Plus Jakarta Sans` | 400, 500, 600, 700 | Navigasi, isi confess, deskripsi album, tombol, seluruh teks Admin. |
| **Scrapbook Accent** | `Caveat` | 500, 600 | *Quotes* kocak pas hover siswa, *caption* di polaroid aib, label `To:` pada template Kertas Surat. |
| **Technical & Receipt** | `JetBrains Mono` | 400, 500, 600 | Nomor absen (`#01`), tanggal album (`2026.10.14`), countdown *Burn* (`05:42:19`), seluruh teks template Struk Belanja. |

### 1.3 Tekstur & Elevasi
- **Paper Grain Overlay:** SVG fractal noise dengan opacity `0.03` dipasang *fixed pointer-events-none* di root halaman publik agar latar `#F6F2EA` terasa seperti kertas cetak tanpa membebani GPU.
- **Shadow Polaroid:** Lembut dan hangat (`0 8px 24px -8px rgba(35, 31, 29, 0.12)`), bukan bayangan hitam pekat.
- **Border Radius:** Kartu editorial memakai sudut tajam halus (`rounded-sm` / `4px` untuk polaroid & foto; `rounded-xl` / `12px` untuk modal & tombol pill/tab).

---

## 2. Navigasi & Layout Global (Publik)

- **Header Sticky Minimalis:**
  - Kiri: Wordmark serif kelas (misal `Cleverzie '27`) dengan garis bawah tipis (`border-b border-hairline`).
  - Tengah/Kanan: 4 link teks bersih (`Beranda`, `Siswa`, `Galeri`, `Confess`).
  - Mobile: Tombol menu simpel atau *bottom navigation bar* bergaya tab bersih agar nyaman diakses satu tangan.
- **Container Max-Width:** `max-w-6xl mx-auto px-4 sm:px-6 lg:px-8`.
- **Footer:** Ringkas dengan gaya kolofon majalah (`Edisi 2026/2027 • Dibuat oleh & untuk Kelas`, tautan Instagram kelas, dan tautan kecil tersembunyi ke `/admin`).

---

## 3. Spesifikasi Visual per Halaman

### 3.1 Beranda (`/`)
- **Hero Editorial:**
  - Label kecil *monospace* di atas: `ARSIP DIGITAL • EDISI 2026/2027 • 34 ANGGOTA`.
  - Judul besar serif (`text-5xl sm:text-7xl tracking-tight leading-[0.95]`).
  - Tagline 1–2 baris dengan `Plus Jakarta Sans`.
  - Frame foto kelas 16:9 / 3:2 berbingkai putih (`p-2 sm:p-3 bg-surface border border-hairline shadow-sm`) dengan catatan tipis di sudut kanan bawah bingkai.
- **Strip Info Kelas:** Grid 3 kolom bergaris tipis (Wali Kelas | Pengurus Inti | Statistik Arsip: jumlah siswa, album, foto).
- **Section Album Terbaru:** 3 kartu tumpukan polaroid + tombol *Lihat Semua Galeri*.
- **Section Teaser Confess:** 1 blok aksen hangat bertuliskan ajakan baca/tulis pesan anonim lengkap dengan badge jumlah pesan *Burn* yang sedang aktif.

### 3.2 Profil Siswa (`/siswa`)
- **Header + Search:** Judul serif + input pencarian ber-border bawah tipis (*editorial underline input*).
- **Grid Kartu Siswa:** `grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-7`.
- **Anatomi Kartu Polaroid:**
  - Frame putih `bg-surface p-2.5 pb-4 border border-hairline transition-all duration-300`.
  - Rasio foto `aspect-[3/4]` dengan `object-cover`.
  - Sudut kiri atas foto: Nomor absen `monospace` kecil (`#01`).
  - Bawah foto: Nama lengkap (serif) + peran/jabatan kecil (jika ada).
  - **Transisi Formal → Aib:**
    - Desktop: Saat `:hover`, kartu miring ringan (`rotate-1` untuk index genap, `-rotate-1` untuk ganjil), foto `formal_photo_url` crossfade ke `candid_photo_url` (`opacity-0` → `opacity-100`), dan muncul stiker teks kecil *Caveat* di tepi bawah foto.
    - Mobile: Tombol toggle kecil ikon *sparkles/flip* di pojok kartu (atau tap langsung buka modal yang memiliki tombol **Mode Formal / Mode Aib** agar tidak bentrok dengan scroll).

### 3.3 Galeri & Album (`/galeri` & `/galeri/[slug]`)
- **Filter Tabs:** Pill horizontal (`Semua`, `Resmi`, `Acara`, `Random`, `Arsip Aib`). Tab `Arsip Aib` diberi aksen titik warna terracotta.
- **Kartu Cover Album:** Efek 2 lembar kartu bayangan di belakang cover utama (`rotate-2` & `-rotate-2`) yang sedikit melebar saat di-hover sehingga terasa seperti tumpukan foto fisik.
- **Isi Album (`/galeri/[slug]`):**
  - Masonry layout (`columns-2 md:columns-3 gap-4 space-y-4`).
  - Jika `album.category === 'aib'`, tiap kartu foto otomatis mendapat elemen dekoratif **washi tape** miring (`-rotate-3`) di bagian atas tengah bingkai.
- **Lightbox Modal:** Latar gelap hangat (`rgba(24, 20, 18, 0.92)`), foto maksimal `85vh`, caption di bawahnya, tombol `Prev/Next`, tombol `Download`, dan tombol tutup (`Esc`).

### 3.4 Confess Wall (`/confess` & `/confess/[id]`)
- **Toolbar:** Tombol CTA utama `Tulis Confess` (Terracotta), search `Cari nama tujuan...`, dan filter tabs (`Semua`, `Mau Hangus`, `Paling Ramai`).
- **Kartu Confess Normal:** Permukaan `#FFFDF9`, border `#DDD5C7`, header `To: [Nama]` (serif italic) + timestamp `monospace`, isi pesan, dan footer (jumlah balasan + ikon download).
- **Kartu Confess Mode Burn:**
  - Border tipis `border-burn/50` dengan latar sangat lembut `#FFF8F6`.
  - Badge pojok kanan atas: ikon api kecil + countdown `JetBrains Mono` berwarna `#C94A38`.
  - Jika sisa waktu `< 60 menit`, titik indikator di sebelah timer berkedip halus (`animate-pulse`).
- **Thread Balasan (`/confess/[id]`):**
  - Garis vertikal tipis di kiri sebagai penghubung balasan.
  - Jika `reply.is_op === true`, tampilkan pill kecil `PENGIRIM (OP)` dengan warna `bg-ink text-surface text-[10px] font-mono tracking-wider`.

---

## 4. Spesifikasi 3 Template Download Card (`html-to-image`)

Render dilakukan pada *hidden/preview export container* dengan dimensi logis tetap agar hasil PNG selalu konsisten di semua ukuran layar:
- **Rasio 9:16 (IG Story):** `540 × 960 px` di-render dengan `pixelRatio: 2` → output **`1080 × 1920 px`**.
- **Rasio 1:1 (IG Feed):** `540 × 540 px` di-render dengan `pixelRatio: 2` → output **`1080 × 1080 px`**.

### Template 1: Editorial Quote Card (Majalah)
- **Latar:** `#F6F2EA` dengan frame garis ganda tipis (`double border` atau garis dalam 16px dari tepi).
- **Header:** Label *monospace* kecil di atas kiri (`CLASS ARCHIVE // CONFESS`) & tanggal di atas kanan.
- **Konten Utama:** `To: [Nama]` (serif italic kecil warna terracotta), tanda kutip serif besar, lalu isi pesan (`Instrument Serif` / `Lora` dengan ukuran adaptif: lebih besar jika pesan pendek `< 120` karakter, mengecil proporsional jika panjang).
- **Area Balasan (0–3 terpilih):** Dipisahkan garis tipis bertuliskan `REPLIES`, tiap balasan tampil rapi dengan label `OP` jika pengirim asli.
- **Footer:** Nama web kelas & edisi di bagian bawah tengah.

### Template 2: Struk Belanja (Analog Receipt)
- **Latar:** Kanvas luar `#E8E1D5`, di tengahnya kertas struk putih termal `#FFFFFF` dengan efek tepi bergerigi (*zig-zag SVG edge*) di atas dan bawah.
- **Tipografi:** 100% `JetBrains Mono` berwarna `#1F1D1B`.
- **Struktur Struk:**
  - Header rata tengah: `*** [NAMA KELAS] MART ***`, tanggal, jam, dan nomor transaksi (`#CNF-XXXX`).
  - Garis putus-putus (`--------------------------------`).
  - `TO      : [NAMA TUJUAN]`
  - `TYPE    : [PERMANENT / BURN 24H]`
  - Garis putus-putus + blok isi pesan utama.
  - Jika ada balasan terpilih: section `ADD-ONS / REPLIES:` berisi 1–3 balasan dengan penanda `[OP]` bila cocok.
  - Footer: `TOTAL MEMORIES ........... PRICELESS` + grafis **Barcode SVG** deterministik berbasis ID confess.

### Template 3: Kertas Surat & Selotip (Scrapbook Note)
- **Latar:** `#EDE5D8` dengan kartu catatan `#FFFDF8` sedikit miring (`-rotate-1`) yang ditempeli dua potong *washi tape* SVG di sudut atas kiri & kanan.
- **Pola Kertas:** Garis horizontal tipis (`repeating-linear-gradient`) ala kertas catatan buku tulis.
- **Tipografi:** `To: [Nama]` memakai font tulisan tangan `Caveat` ukuran besar, isi pesan `Plus Jakarta Sans` yang nyaman dibaca, balasan terpilih tampil seperti tempelan *mini sticky note* di bagian bawah.

### Stempel Khusus Mode Burn (Berlaku di Semua Template)
- Muncul otomatis jika `confess.is_burn === true`.
- Bentuk kotak ber-border ganda merah tinta (`#C94A38`), sudut miring `-12deg`, opacity `0.85`, diposisikan di kanan atas kartu:
  ```text
  [ SAVED BEFORE BURNED ]
  CAPTURED AT 14:32 WIB
  ```

---

## 5. Gaya Visual Dashboard Admin (`/admin`)

Halaman `/admin` sengaja **tidak menggunakan tekstur kertas atau elemen miring** agar efisien dipakai kerja saat mengunggah puluhan foto:
- Latar bersih `#F8FAFC` / `#F9F8F6`, kartu putih `#FFFFFF`, border jelas `#E5E7EB`, font 100% `Plus Jakarta Sans` + `JetBrains Mono` untuk statistik/ID.
- Sidebar kiri tetap di desktop (collapsible drawer di mobile) dengan 4 menu: `Siswa`, `Galeri & Album`, `Moderasi Confess`, `Pengaturan Web`, plus tombol `Lihat Web Publik` dan `Logout`.
