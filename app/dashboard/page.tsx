import RoleGuard from '@/components/ui/RoleGuard';
import { createClient } from '@/lib/supabase/server';
import { getStudentAttendanceStats } from '@/lib/attendance';
import ClientDashboard from './ClientDashboard';
import { redirect } from 'next/navigation';

export default async function DashboardPage() {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    redirect('/');
  }

  const stats = await getStudentAttendanceStats(supabase, session.user.id);

  return (
    <RoleGuard allowedRoles={['student']}>
      <ClientDashboard stats={stats} profile={stats.profile} />
    </RoleGuard>
  );
}
