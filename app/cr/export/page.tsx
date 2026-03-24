import RoleGuard from '@/components/ui/RoleGuard';
import { createClient } from '@/lib/supabase/server';
import ClientExport from './ClientExport';
import { redirect } from 'next/navigation';

export default async function ExportPage() {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) redirect('/');

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
  
  if (!profile || (profile.role !== 'cr' && profile.role !== 'super_admin' && profile.role !== 'faculty_admin')) {
     redirect('/dashboard');
  }

  let subjectsQuery = supabase.from('subjects').select('*');
  if (profile.role === 'cr') {
     subjectsQuery = subjectsQuery.eq('section', profile.section);
  }

  const { data: subjects } = await subjectsQuery;

  const { data: uniqueSectionsObj } = await supabase.from('profiles').select('section').neq('section', null);
  const allSections = Array.from(new Set(uniqueSectionsObj?.map(s => s.section).filter(Boolean))) as string[];

  return (
    <RoleGuard allowedRoles={['cr', 'super_admin', 'faculty_admin']}>
      <ClientExport profile={profile} subjects={subjects || []} allSections={allSections.sort()} />
    </RoleGuard>
  );
}
