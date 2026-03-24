import RoleGuard from '@/components/ui/RoleGuard';
import { createClient } from '@/lib/supabase/server';
import ClientCRAssignment from './ClientCRAssignment';
import { redirect } from 'next/navigation';

export default async function CRAssignmentPage() {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) redirect('/');

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', session.user.id).single();
  if (profile?.role !== 'super_admin') {
     redirect('/admin');
  }

  const { data: people } = await supabase
    .from('profiles')
    .select('*')
    .in('role', ['cr', 'student'])
    .order('college_id', { ascending: true });

  const { data: uniqueSectionsObj } = await supabase.from('profiles').select('section').neq('section', null);
  const sections = Array.from(new Set(uniqueSectionsObj?.map(s => s.section).filter(Boolean))) as string[];

  return (
    <RoleGuard allowedRoles={['super_admin']}>
      <ClientCRAssignment people={people || []} sections={sections.sort()} />
    </RoleGuard>
  );
}
