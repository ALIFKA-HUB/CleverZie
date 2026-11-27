import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      redirect('/admin/siswa');
    }
  }

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[#F8F7F5] px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-[#1F1C1A]">
              Masuk Admin Cleverzie
            </h1>
            <p className="mt-1.5 text-sm text-[#5C554F]">
              Gunakan akun pengurus yang terdaftar di Supabase Authentication.
            </p>
          </div>

          <AdminLoginForm />
        </div>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5C554F] transition-colors hover:text-[#1F1C1A]"
          >
            <ArrowLeft size={16} weight="regular" aria-hidden="true" />
            <span>Kembali ke Beranda Publik</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
