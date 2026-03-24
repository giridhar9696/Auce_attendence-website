import RoleGuard from '@/components/ui/RoleGuard';
import { createClient } from '@/lib/supabase/server';
import ClientAttendanceSheet from './ClientAttendanceSheet';
import { redirect } from 'next/navigation';

export default async function AttendancePage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data: { session: authSession } } = await supabase.auth.getSession();
  
  if (!authSession) redirect('/');

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authSession.user.id)
    .single();

  if (!profile || profile.role !== 'cr') {
     redirect('/dashboard');
  }

  const { data: sessionData } = await supabase
    .from('sessions')
    .select('*, subject:subjects(*)')
    .eq('id', params.id)
    .single();

  if (!sessionData) {
     redirect('/cr');
  }

  let studentsQuery = supabase
    .from('profiles')
    .select('*')
    .eq('role', 'student')
    .eq('section', sessionData.section)
    .order('college_id', { ascending: true });

  if (sessionData.batch) {
     studentsQuery = studentsQuery.eq('batch', sessionData.batch);
  }

  const { data: students } = await studentsQuery;

  const { data: attendance } = await supabase
    .from('attendance')
    .select('*')
    .eq('session_id', params.id);

  return (
    <RoleGuard allowedRoles={['cr', 'super_admin']}>
      <ClientAttendanceSheet 
        session={sessionData} 
        students={students || []} 
        existingAttendance={attendance || []} 
        crId={profile.id}
      />
    </RoleGuard>
  );
}
