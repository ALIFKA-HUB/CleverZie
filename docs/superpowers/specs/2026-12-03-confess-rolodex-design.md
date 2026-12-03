# Confess Rolodex & Tear-Off Detail Design

**Date:** 2026-12-03  
**Status:** Draft — Awaiting Approval  
**Scope:** Homepage `Mading Confess` section (`ConfessBand`) & homepage confess query limit

---

## 1. Intent & Why

Mengganti tampilan 3 sticky note statis di section **Mading Confess** pada beranda (`src/components/home/ConfessBand.tsx`) menjadi **3D Desktop Rolodex** interaktif yang terinspirasi dari `@sourasith.design` — tempat kartu indeks berporos silinder dengan 2 ring besi, knop putar kiri-kanan, rangka kawat, dan tumpukan kartu bernomor warna-warni yang terus membalik satu per satu.

Konsep ini sangat menyatu dengan tema scrapbook kertas krem CleverZie '27 dan memberi satu momen interaktif yang berkesan di beranda: saat kartu paling depan diklik, kartunya mengalami animasi **dirobek lepas dari ring Rolodex** lalu langsung terbuka di tempat sebagai kartu baca lengkap tanpa jeda pindah halaman.

---

## 2. Goals, Non-Goals, & Anti-Goals

### Goals
- Menampilkan hingga **6 confess terbaru** di beranda dalam bentuk deck Rolodex (`01`–`06`) dengan tab indeks berwarna pastel/warm yang terikat pada `:root` tokens.
- Layout 2 kolom asimetris di desktop (kiri: judul, deskripsi singkat, indikator pesan hangus, counter aktif `01 / 06` + `Untuk: ...`, dan tombol `Buka Ruang Confess`; kanan: 3D Rolodex dalam perspektif 3/4).
- Kartu terdepan otomatis membalik (`auto-flip`) setiap beberapa detik, **berhenti otomatis saat hover/focus** atau saat detail sedang dibuka, dan bisa diputar manual lewat **knop kiri/kanan** maupun **klik tab nomor**.
- Klik kartu aktif memicu **animasi robek dari alatnya** (tarikan ke atas, lubang ring di tepi bawah terlihat robek/berlekuk, kartu terlepas melayang keluar) lalu mendarat mulus sebagai **overlay kartu baca di tempat** (`role="dialog"`).
- Isi overlay detail: tujuan (`Untuk: ...`), badge mode hangus (jika ada), pesan lengkap (tidak terpotong `line-clamp`), jumlah balasan, tombol **"Buka utas & balas"** ke `/confess/[id]`, dan tombol tutup (`Esc` / klik backdrop / tombol `Tutup`) yang mengembalikan fokus ke Rolodex.
- Tetap nyaman dan proporsional di mobile (`390px`) tanpa overflow horizontal.

### Non-Goals
- Tidak mengubah halaman `/confess` (papan confess utama) maupun `/confess/[id]` (halaman utas & balas anonim).
- Tidak memindahkan form kirim balasan / Cloudflare Turnstile ke dalam overlay beranda.
- Tidak mengubah schema Supabase, RLS, maupun endpoint `/api/confess*`.

### Anti-Goals
- Tidak menambah dependency berat (`three`, `@react-three/fiber`, `framer-motion`).
- Tidak menggunakan warna literal di luar `:root` di `src/app/globals.css`, tidak melanggar Hallmark Floor (`transition: all`, eyebrow tracked uppercase, middle-dot chains, `h-screen`, `100vw`).
- Tidak membuat animasi memaksa bagi pengguna dengan `prefers-reduced-motion: reduce` (auto-flip mati & transisi robek disederhanakan menjadi fade/scale instan).

---

## 3. Constraints

- **Zero new dependencies:** Dibangun murni dengan React 19, Tailwind CSS v4, CSS 3D transforms (`perspective`, `transform-style: preserve-3d`, `rotateX`), SVG untuk hardware Rolodex, dan `@phosphor-icons/react`.
- **Token-only palette:** Semua warna hardware Rolodex (silinder gelap, kilap metalik, rangka kawat, 6 warna tab indeks `01`–`06`, kertas depan/belakang kartu) harus dideklarasikan sebagai CSS custom properties di `:root` dalam `src/app/globals.css`.
- **Data sourcing:** `getHomePageData()` di `src/lib/public-data.ts` dinaikkan kuota `public_confesses` dari `.limit(3)` menjadi `.limit(6)`. Jika jumlah confess di database kurang dari 6 (termasuk 0 atau 1), Rolodex tetap tampil rapi tanpa crash (fallback empty state tetap sama jika 0).
- **Accessibility:**
  - Knop putar kiri/kanan berupa `<button>` dengan `aria-label` jelas (`Kartu confess sebelumnya` / `Kartu confess berikutnya`).
  - Tab indeks & kartu depan bisa diakses via keyboard (`Enter`/`Space`), dengan `:focus-visible` instan.
  - Overlay robekan menggunakan `role="dialog"`, `aria-modal="true"`, trap/restore focus ke pemicu, dan menutup pada `Escape`.

---

## 4. Approaches Considered

### Opsi 1 — Pure CSS 3D + SVG Hardware *(Dipilih)*
Rangka kawat, poros silinder, knop gerigi kiri-kanan, dan 2 ring besi digambar dengan SVG + CSS shading pada sudut 3/4 tetap; tumpukan kartu menggunakan DOM HTML asli dengan CSS 3D (`rotateX` berporos di ring tengah).
- **Tradeoff:** Sudut pandang alat tidak bisa diputar 360° bebas, tetapi **0 KB library baru**, teks confess 100% tajam & aksesibel, ringan di mobile, dan animasi robek lubang ring ke overlay baca bisa dikontrol sangat presisi.

### Opsi 2 — WebGL 3D (Three.js / React Three Fiber)
Model 3D penuh di `<canvas>` WebGL.
- **Tradeoff:** Pencahayaan 3D nyata dan kamera bebas, tetapi menambah ~150–200 KB+ bundle, lebih berat di HP kelas menengah/bawah, dan merender teks confess dinamis + transisi robek ke modal DOM jauh lebih kompleks serta rentan glitch.

**Keputusan:** **Opsi 1** dipilih karena paling cepat, ringan, menyatu dengan estetika scrapbook CleverZie, dan optimal untuk efek robek ke overlay baca.

---

## 5. Decided Interaction & Visual Flow

1. **Struktur Section (`ConfessBand`):**
   - **Kolom Kiri (~42%):** Judul `Mading Confess`, deskripsi singkat, badge jumlah pesan hangus (jika `burnCount > 0`), baris indikator kartu aktif (`01 / 06` + `Untuk: <to_name>` yang sinkron saat kartu membalik), dan tombol `Buka Ruang Confess`.
   - **Kolom Kanan (~58%):** 3D Rolodex berbingkai kawat & poros tengah, menampilkan kartu aktif menghadap ke atas di atas poros, tumpukan kartu berikutnya sedikit mengintip di belakang atas dengan tab nomor `01`–`06` berjejer, dan tumpukan kartu yang sudah dibalik menghadap ke bawah di dek bawah.
2. **Mekanisme Flip:**
   - Auto-flip setiap ~4 detik (berhenti otomatis saat pointer hover di area Rolodex, ada elemen di dalamnya yang fokus, halaman tidak terlihat, modal terbuka, atau `prefers-reduced-motion: reduce`).
   - Saat berpindah ke kartu berikutnya, kartu depan berotasi ~180° ke depan-bawah pada poros ring (`transform-origin: bottom center`) dengan bayangan bergerak, mengungkap kartu berikutnya di belakangnya.
   - Klik knop kiri/kanan atau klik tab nomor memutar deck secara manual.
3. **Animasi "Dirobek dari Alatnya" (Tear-Off) & Overlay Detail:**
   - Klik kartu aktif (atau tombol `Tarik & baca` di kartu) memicu fase **tear-off** (~380ms):
     1. Kartu sedikit terangkat & miring (`translateY` + `rotateZ`) seolah ditarik dari kedua ring besi, memperlihatkan 2 lekukan lubang ring (T-slot / punched notch) di tepi bawah kartu yang terlepas dari ring.
     2. Backdrop scrim muncul dan kartu mendarat di tengah layar sebagai **overlay kartu indeks robekan** berukuran penuh dengan 2 bekas lubang robek di tepi bawahnya.
   - **Isi Overlay:** `Untuk: <to_name>`, badge `Mode hangus` (bila `is_burn`), teks lengkap `message`, jumlah `reply_count` balasan, tombol utama **"Buka utas & balas"** (`href="/confess/[id]"`), dan tombol tutup (`Tutup` / ikon `X` / klik backdrop / `Esc`).

---

## 6. Left to the Builder

- Kalibrasi angka perspektif CSS (`perspective`, sudut `rotateX`/`rotateY`), kurva easing animasi flip & tear-off, dan durasi micro-phase agar terasa fisik tapi tetap gesit.
- Geometri detail SVG untuk rangka kawat, poros silinder glossy, knop gerigi, ring besi, dan bentuk potongan lubang ring (`clip-path` / SVG mask) di tepi bawah kartu.
- Penyesuaian skala responsif Rolodex di breakpoint `< 640px` agar tetap utuh tanpa terpotong atau overflow.
- Unit test untuk interaksi deck (flip manual via knop & tab, sinkronisasi counter, buka & tutup overlay robek, keyboard `Escape`, empty state).
