import { SettingsForm } from '@/components/admin/SettingsForm';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { SiteSettings } from '@/types/database';

export const dynamic = 'force-dynamic';

const DEFAULT_SETTINGS: SiteSettings = {
  id: 1,
  class_name: 'XII PPLG - RPL 1',
  edition_label: 'Cleverzie, edisi 2026/2027',
  tagline:
    'Tiga tahun satu ruangan, ratusan foto aib, dan satu arsip buat dibuka lagi nanti.',
  homeroom_teacher: 'Wali Kelas (isi lewat Admin)',
  hero_image_url: null,
  hero_image_path: null,
  instagram_url: null,
  core_committee_json: [
    { role: 'Ketua Kelas', name: 'Isi lewat Admin' },
    { role: 'Wakil Ketua', name: 'Isi lewat Admin' },
    { role: 'Sekretaris', name: 'Isi lewat Admin' },
    { role: 'Bendahara', name: 'Isi lewat Admin' },
  ],
  is_confess_open: true,
  updated_at: new Date().toISOString(),
};

export default async function AdminSettingsPage() {
  let settings: SiteSettings = DEFAULT_SETTINGS;
  let loadError: string | null = null;

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (error) {
      loadError =
        'Gagal memuat pengaturan dari database. Muat ulang halaman sebelum menyimpan agar data produksi tidak tertimpa.';
    } else if (data) {
      settings = {
        ...DEFAULT_SETTINGS,
        ...(data as SiteSettings),
        core_committee_json: Array.isArray(data.core_committee_json)
          ? data.core_committee_json
          : DEFAULT_SETTINGS.core_committee_json,
      };
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#1F1C1A]">
          Pengaturan Web
        </h1>
        <p className="mt-1 text-sm text-[#5C554F]">
          Perbarui identitas kelas, foto hero, susunan pengurus, dan status
          confess.
        </p>
      </div>

      <SettingsForm initialSettings={settings} loadError={loadError} />
    </div>
  );
}
