# Database Schema & Security Policies (Supabase PostgreSQL)

Salin dan jalankan skrip SQL di bawah ini secara berurutan melalui **Supabase Dashboard → SQL Editor**.

---

## 1. Extensions & Custom Types

```sql
-- Extension untuk UUID dan fungsi hash/random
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
  edition_label TEXT NOT NULL DEFAULT 'EDISI 2026/2027',
  tagline TEXT NOT NULL DEFAULT 'Arsip kenangan, cerita, dan segala kekacauan kecil kita.',
  homeroom_teacher TEXT NOT NULL DEFAULT 'Wali Kelas',
  hero_image_url TEXT,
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
  candid_photo_url TEXT,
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

-- 7. Rate Limiter Publik (Hanya diakses oleh Service Role)
CREATE TABLE IF NOT EXISTS public.confess_rate_limits (
  ip_hash TEXT NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN ('confess', 'reply')),
  last_action_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (ip_hash, action_type)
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

## 4. Row Level Security (RLS) Policies

**Prinsip Keamanan:**
- Publik (`anon`) hanya boleh `SELECT` data publik.
- Kolom sensitif `op_token_hash` di `confesses` sebaiknya tidak pernah dikirim ke client (selalu pilih kolom eksplisit di query API/SSR, atau gunakan View publik `public_confesses`).
- Semua `INSERT` publik pada `confesses` & `replies` melewati Next.js Route Handler menggunakan **Service Role Key** (bypass RLS setelah lulus Turnstile, profanity filter, dan rate limit).
- Admin terautentikasi (`authenticated`) memiliki akses penuh mengelola konten.

```sql
-- Aktifkan RLS di seluruh tabel
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.confesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.confess_rate_limits ENABLE ROW LEVEL SECURITY;

-- SITE SETTINGS: Publik baca, Admin update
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

-- CONFESSES: Publik hanya baca yang BELUM hangus; Admin baca & hapus
CREATE POLICY "Public can read active confesses"
  ON public.confesses FOR SELECT
  USING (expires_at IS NULL OR expires_at > NOW());

CREATE POLICY "Authenticated admins can delete confesses"
  ON public.confesses FOR DELETE
  TO authenticated
  USING (true);

-- REPLIES: Publik hanya baca reply dari confess yang BELUM hangus; Admin hapus
CREATE POLICY "Public can read replies of active confesses"
  ON public.replies FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.confesses c
      WHERE c.id = replies.confess_id
        AND (c.expires_at IS NULL OR c.expires_at > NOW())
    )
  );

CREATE POLICY "Authenticated admins can delete replies"
  ON public.replies FOR DELETE
  TO authenticated
  USING (true);

-- VIEW Publik Aman (tanpa kolom op_token_hash)
CREATE OR REPLACE VIEW public.public_confesses AS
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

-- RATE LIMITS: Tidak ada policy untuk anon/authenticated (100% tertutup, hanya Service Role)
```

---

## 5. Supabase Storage Bucket & Policies

```sql
-- Buat bucket publik bernama 'class-media' (batas file 2 MB karena sudah dikompres WebP di client)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'class-media',
  'class-media',
  true,
  2097152,
  ARRAY['image/webp', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO NOTHING;

-- Publik boleh melihat/download file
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

## 6. Auto-Delete Burn Confess (`pg_cron`)

Aktifkan extension `pg_cron` lewat **Supabase Dashboard → Database → Extensions**, lalu jalankan:

```sql
-- Hapus otomatis setiap 30 menit semua confess Burn yang sudah melewati expires_at
-- (replies ikut terhapus otomatis karena ON DELETE CASCADE)
SELECT cron.schedule(
  'purge-expired-burn-confesses',
  '*/30 * * * *',
  $$
    DELETE FROM public.confesses
    WHERE is_burn = TRUE AND expires_at <= NOW();
  $$
);

-- Bersihkan catatan rate limit yang lebih lama dari 24 jam setiap hari pukul 03:00 UTC
SELECT cron.schedule(
  'purge-old-rate-limits',
  '0 3 * * *',
  $$
    DELETE FROM public.confess_rate_limits
    WHERE last_action_at < NOW() - INTERVAL '24 hours';
  $$
);
```

---

## 7. Seed Data Awal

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
  'CLEVERZIE • EDISI 2026/2027',
  'Tiga tahun bareng, ribuan foto aib, dan satu arsip digital buat diingat nanti.',
  'Nama Wali Kelas',
  '[
    {"role": "Ketua Kelas", "name": "Nama Ketua"},
    {"role": "Wakil Ketua", "name": "Nama Wakil"},
    {"role": "Sekretaris", "name": "Nama Sekretaris"},
    {"role": "Bendahara", "name": "Nama Bendahara"}
  ]'::jsonb,
  TRUE
)
ON CONFLICT (id) DO NOTHING;
```
