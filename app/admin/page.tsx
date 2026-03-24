import RoleGuard from '@/components/ui/RoleGuard';
import { createClient } from '@/lib/supabase/server';
import ClientAdminDashboard from './ClientAdminDashboard';
import { redirect } from 'next/navigation';

export default async function AdminPage() {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) redirect('/');

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
  if (!profile || (profile.role !== 'faculty_admin' && profile.role !== 'super_admin')) {
     redirect('/dashboard');
  }

  const { data: uniqueSectionsObj } = await supabase.from('profiles').select('section').neq('section', null);
  const sectionsSet = new Set(uniqueSectionsObj?.map(s => s.section).filter(Boolean));
  
  const { count: studentCount } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student');
  const { count: crCount } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'cr');
  const { count: subjectCount } = await supabase.from('subjects').select('*', { count: 'exact', head: true });

  const stats = {
    sections: sectionsSet.size,
    students: studentCount || 0,
    crs: crCount || 0,
    subjects: subjectCount || 0
  };

  const { data: allStudents } = await supabase.from('profiles').select('*').in('role', ['student', 'cr']).order('college_id', { ascending: true });
  const { data: allSessions } = await supabase.from('sessions').select('*').eq('is_locked', true);
  const { data: allAttendance } = await supabase.from('attendance').select('*').eq('status', 'present');

  const sections = Array.from(sectionsSet) as string[];
  
  const sectionReports = sections.map(section => {
      const sectionStudents = allStudents?.filter(s => s.section === section) || [];
      const sectionSessions = allSessions?.filter(s => s.section === section) || [];
      
      const computedStudents = sectionStudents.map(student => {
          const validSessions = sectionSessions.filter(s => !s.batch || s.batch === student.batch);
          const totalHeld = validSessions.length;
          
          const attendedIds = new Set(allAttendance?.filter(a => a.student_id === student.id).map(a => a.session_id) || []);
          const totalAttended = validSessions.filter(s => attendedIds.has(s.id)).length;
          
          const overall = totalHeld === 0 ? 100 : (totalAttended / totalHeld) * 100;
          return { ...student, overall, totalHeld, totalAttended };
      });

      const avgOverall = computedStudents.length ? computedStudents.reduce((acc, s) => acc + s.overall, 0) / computedStudents.length : 0;
      const below75 = computedStudents.filter(s => s.overall < 75).length;

      return {
         section,
         avgOverall,
         below75,
         students: computedStudents
      }
  });

  return (
    <RoleGuard allowedRoles={['faculty_admin', 'super_admin']}>
      <ClientAdminDashboard 
        profile={profile} 
        stats={stats}
        sectionReports={sectionReports}
      />
    </RoleGuard>
  );
}
