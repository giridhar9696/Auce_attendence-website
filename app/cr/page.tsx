import RoleGuard from '@/components/ui/RoleGuard';
import { createClient } from '@/lib/supabase/server';
import ClientCRDashboard from './ClientCRDashboard';
import { redirect } from 'next/navigation';

export default async function CRDashboardPage() {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) redirect('/');

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', session.user.id)
    .single();

  if (!profile || profile.role !== 'cr') {
     redirect('/dashboard');
  }

  const { data: subjects } = await supabase
    .from('subjects')
    .select('*')
    .eq('section', profile.section);

  const today = new Date().toISOString().split('T')[0];
  const { data: todaySessions } = await supabase
    .from('sessions')
    .select('*')
    .eq('section', profile.section)
    .eq('date', today);

  const { data: recentSessions } = await supabase
    .from('sessions')
    .select(`
      *,
      subject:subjects(name)
    `)
    .eq('section', profile.section)
    .eq('is_locked', false)
    .order('date', { ascending: false })
    .limit(20);

  const { data: crs } = await supabase
    .from('profiles')
    .select('id, name')
    .eq('section', profile.section)
    .eq('role', 'cr');

  return (
    <RoleGuard allowedRoles={['cr']}>
      <ClientCRDashboard 
        profile={profile} 
        subjects={subjects || []} 
        todaySessions={todaySessions || []} 
        recentSessions={recentSessions || []} 
        crs={crs || []}
      />
    </RoleGuard>
  );
}
