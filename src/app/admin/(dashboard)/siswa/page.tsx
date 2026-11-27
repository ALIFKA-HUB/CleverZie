import { StudentManager } from '@/components/admin/StudentManager';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { Student } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminStudentsPage() {
  let students: Student[] = [];

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
      .from('students')
      .select('*')
      .order('absent_number', { ascending: true });

    students = (data as Student[] | null) ?? [];
  }

  return <StudentManager students={students} />;
}
