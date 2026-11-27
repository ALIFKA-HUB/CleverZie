# Database Schema, Security Policies & Seed (Supabase PostgreSQL)

Salin dan jalankan skrip SQL di bawah ini secara berurutan melalui **Supabase Dashboard -> SQL Editor** (atau melalui migrasi Supabase).

---

## 1. Extensions & Custom Types

```sql
-- Extension untuk UUID dan fungsi kriptografi
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Kategori album galeri
DO $$ BEGIN
  CREATE TYPE album_category AS ENUM ('resmi', 'acara', 'random', 'aib');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
```

---

## 2. Tables & Indexes

```sql
-- 1. Pengaturan Umum Website (Single Row: id = 1)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  class_name TEXT NOT NULL DEFAULT 'XII PPLG - RPL 1',
  edition_label TEXT NOT NULL DEFAULT 'Cleverzie, edisi 2026/2027',
  tagline TEXT NOT NULL DEFAULT 'Tiga tahun satu ruangan, ratusan foto aib, dan satu arsip buat dibuka lagi nanti.',
  homeroom_teacher TEXT NOT NULL DEFAULT 'Wali Kelas (belum diisi)',
  hero_image_url TEXT,
  hero_image_path TEXT,
  instagram_url TEXT,
  core_committee_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_confess_open BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Profil Siswa
CREATE TABLE IF NOT EXISTS public.students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  absent_number SMALLINT NOT NULL UNIQUE CHECK (absent_number > 0),
  full_name TEXT NOT NULL,
  nickname TEXT NOT NULL,
  birth_date DATE,
  role_title TEXT,
  quote TEXT,
  formal_photo_url TEXT,
  formal_photo_path TEXT,
  candid_photo_url TEXT,
  candid_photo_path TEXT,
  social_links_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_students_absent ON public.students (absent_number ASC);

-- 3. Album Galeri
CREATE TABLE IF NOT EXISTS public.albums (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category album_category NOT NULL DEFAULT 'acara',
  event_date DATE NOT NULL DEFAULT CURRENT_DATE,
  description TEXT,
  cover_photo_url TEXT,
  cover_photo_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_albums_category_date ON public.albums (category, event_date DESC);

-- 4. Foto di Dalam Album
CREATE TABLE IF NOT EXISTS public.photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id UUID NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  caption TEXT,
  width INTEGER,
  height INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_photos_album_created ON public.photos (album_id, created_at DESC);

-- 5. Confess Wall
CREATE TABLE IF NOT EXISTS public.confesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  to_name TEXT NOT NULL CHECK (char_length(to_name) BETWEEN 1 AND 50),
  message TEXT NOT NULL CHECK (char_length(message) BETWEEN 3 AND 400),
  is_burn BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at TIMESTAMPTZ,
  op_token_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_burn_expiry CHECK (
    (is_burn = FALSE AND expires_at IS NULL) OR
    (is_burn = TRUE AND expires_at IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_confesses_created ON public.confesses (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_confesses_expires ON public.confesses (expires_at) WHERE expires_at IS NOT NULL;

-- 6. Balasan Confess (Reply Thread)
CREATE TABLE IF NOT EXISTS public.replies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  confess_id UUID NOT NULL REFERENCES public.confesses(id) ON DELETE CASCADE,
  message TEXT NOT NULL CHECK (char_length(message) BETWEEN 1 AND 250),
  is_op BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_replies_confess_created ON public.replies (confess_id, created_at ASC);

-- 7. Hybrid Rate Limiter Publik (Device Cookie Bucket + IP Burst Bucket, khusus Service Role)
CREATE TABLE IF NOT EXISTS public.confess_rate_limits (
  bucket_key TEXT NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN ('confess', 'reply')),
  window_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  hit_count SMALLINT NOT NULL DEFAULT 1 CHECK (hit_count > 0),
  PRIMARY KEY (bucket_key, action_type)
);
```

---

## 3. Trigger Otomatis `updated_at`

```sql
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_students_updated_at ON public.students;
CREATE TRIGGER trg_students_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_albums_updated_at ON public.albums;
CREATE TRIGGER trg_albums_updated_at
  BEFORE UPDATE ON public.albums
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
```

---

## 4. Row Level Security (RLS) & Proteksi Kolom Sensitif

**Prinsip Keamanan Ketat:**
- Hak `SELECT` pada kolom `op_token_hash` **dicabut secara eksplisit** dari role `anon` dan `authenticated` (`REVOKE SELECT (op_token_hash)`). Dengan demikian, menembak PostgREST `/rest/v1/confesses?select=op_token_hash` dengan anon key dijamin gagal (`permission denied`), sedangkan `service_role` di Next.js Route Handler tetap bisa memverifikasi token OP.
- View publik `public.public_confesses` memakai `WITH (security_invoker = true)` agar tunduk penuh pada RLS pemanggil.
- Seluruh `INSERT` pada `confesses` & `replies` melewati Next.js Route Handler memakai `service_role` (setelah lulus Turnstile, Hybrid Rate-Limit, dan filter kata kasar).

```sql
-- Aktifkan RLS di seluruh tabel
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.confesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.confess_rate_limits ENABLE ROW LEVEL SECURITY;

-- PROTEKSI KOLOM SENSITIF: Larang anon & authenticated membaca op_token_hash
REVOKE SELECT ON public.confesses FROM anon, authenticated;
GRANT SELECT (id, to_name, message, is_burn, expires_at, created_at) ON public.confesses TO anon, authenticated;

-- SITE SETTINGS: Publik baca, Admin kelola
CREATE POLICY "Public can read site_settings"
  ON public.site_settings FOR SELECT
  USING (true);

CREATE POLICY "Authenticated admins can manage site_settings"
  ON public.site_settings FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- STUDENTS: Publik baca, Admin CRUD
CREATE POLICY "Public can read students"
  ON public.students FOR SELECT
  USING (true);

CREATE POLICY "Authenticated admins can manage students"
  ON public.students FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ALBUMS: Publik baca, Admin CRUD
CREATE POLICY "Public can read albums"
  ON public.albums FOR SELECT
  USING (true);

CREATE POLICY "Authenticated admins can manage albums"
  ON public.albums FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- PHOTOS: Publik baca, Admin CRUD
CREATE POLICY "Public can read photos"
  ON public.photos FOR SELECT
  USING (true);

CREATE POLICY "Authenticated admins can manage photos"
  ON public.photos FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- CONFESSES: Publik hanya baca yang aktif; Admin bisa baca semua & hapus
CREATE POLICY "Public can read active confesses"
  ON public.confesses FOR SELECT
  TO anon
  USING (expires_at IS NULL OR expires_at > NOW());

CREATE POLICY "Authenticated admins can read all confesses"
  ON public.confesses FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated admins can delete confesses"
  ON public.confesses FOR DELETE
  TO authenticated
  USING (true);

-- REPLIES: Publik hanya baca reply dari confess aktif; Admin baca & hapus
CREATE POLICY "Public can read replies of active confesses"
  ON public.replies FOR SELECT
  TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.confesses c
      WHERE c.id = replies.confess_id
        AND (c.expires_at IS NULL OR c.expires_at > NOW())
    )
  );

CREATE POLICY "Authenticated admins can read all replies"
  ON public.replies FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated admins can delete replies"
  ON public.replies FOR DELETE
  TO authenticated
  USING (true);

-- VIEW Publik Aman (security_invoker = true, bebas op_token_hash)
CREATE OR REPLACE VIEW public.public_confesses
WITH (security_invoker = true) AS
SELECT
  c.id,
  c.to_name,
  c.message,
  c.is_burn,
  c.expires_at,
  c.created_at,
  COUNT(r.id)::INTEGER AS reply_count
FROM public.confesses c
LEFT JOIN public.replies r ON r.confess_id = c.id
WHERE c.expires_at IS NULL OR c.expires_at > NOW()
GROUP BY c.id;

GRANT SELECT ON public.public_confesses TO anon, authenticated;

-- RATE LIMITS: Tidak ada policy untuk anon/authenticated (100% tertutup, hanya Service Role)
```

---

## 5. Supabase Storage Bucket & Policies

```sql
-- Buat bucket publik 'class-media' (batas 2 MB karena sudah dikompresi WebP di client)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'class-media',
  'class-media',
  true,
  2097152,
  ARRAY['image/webp', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO NOTHING;

-- Publik boleh melihat/mengunduh file
CREATE POLICY "Public read access for class-media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'class-media');

-- Hanya Admin terautentikasi yang boleh upload, update, dan hapus file
CREATE POLICY "Authenticated admins can upload class-media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'class-media');

CREATE POLICY "Authenticated admins can update class-media"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'class-media');

CREATE POLICY "Authenticated admins can delete class-media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'class-media');
```

---

## 6. Auto-Delete Burn Confess (`pg_cron` - Opsional Garbage Collector)

Aktifkan extension `pg_cron` lewat **Supabase Dashboard -> Database -> Extensions** (catatan: meskipun `pg_cron` belum aktif, RLS dan API sudah menyembunyikan confess kedaluwarsa secara *real-time* tepat pada detiknya):

```sql
-- Hapus otomatis setiap 30 menit semua confess Burn yang melewati expires_at
SELECT cron.schedule(
  'purge-expired-burn-confesses',
  '*/30 * * * *',
  $$
    DELETE FROM public.confesses
    WHERE is_burn = TRUE AND expires_at <= NOW();
  $$
);

-- Bersihkan catatan rate limit yang lebih lama dari 24 jam setiap pukul 03:00 UTC
SELECT cron.schedule(
  'purge-old-rate-limits',
  '0 3 * * *',
  $$
    DELETE FROM public.confess_rate_limits
    WHERE window_start < NOW() - INTERVAL '24 hours';
  $$
);
```

---

## 7. Seed Data Awal & Sampel Terstruktur

Data di bawah menyediakan pengaturan awal Beranda beserta contoh siswa *stand-in* berlabel sampel jelas (bebas klaim palsu, foto `NULL` dirender sebagai slot stand-in rapi sampai diganti lewat `/admin`):

```sql
INSERT INTO public.site_settings (
  id,
  class_name,
  edition_label,
  tagline,
  homeroom_teacher,
  core_committee_json,
  is_confess_open
)
VALUES (
  1,
  'XII PPLG - RPL 1',
  'Cleverzie, edisi 2026/2027',
  'Tiga tahun satu ruangan, ratusan foto aib, dan satu arsip buat dibuka lagi nanti.',
  'Wali Kelas (isi lewat Admin)',
  '[
    {"role": "Ketua Kelas", "name": "Isi lewat Admin"},
    {"role": "Wakil Ketua", "name": "Isi lewat Admin"},
    {"role": "Sekretaris", "name": "Isi lewat Admin"},
    {"role": "Bendahara", "name": "Isi lewat Admin"}
  ]'::jsonb,
  TRUE
)
ON CONFLICT (id) DO NOTHING;

-- Opsional: Contoh 2 baris profil sampel untuk verifikasi tampilan awal sebelum diisi dari /admin/siswa
INSERT INTO public.students (absent_number, full_name, nickname, role_title, quote)
VALUES
  (1, 'Contoh Siswa 01 (Sampel)', 'Siswa 01', 'Ketua Kelas', 'Data sampel awal, silakan perbarui lewat halaman Admin.'),
  (2, 'Contoh Siswa 02 (Sampel)', 'Siswa 02', NULL, 'Slot foto otomatis berubah begitu foto asli diunggah.')
ON CONFLICT (absent_number) DO NOTHING;
```
