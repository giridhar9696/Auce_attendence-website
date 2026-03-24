import { SupabaseClient } from '@supabase/supabase-js'

export async function getStudentAttendanceStats(supabase: SupabaseClient, studentId: string) {
  // 1. Get student profile 
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', studentId)
    .single()
    
  if (!profile) throw new Error("Profile not found")

  // 2. Get all subjects for section
  const { data: subjects } = await supabase
    .from('subjects')
    .select('*')
    .eq('section', profile.section)

  // 3. Get all locked sessions for this section
  const { data: sessions } = await supabase
    .from('sessions')
    .select('*')
    .eq('section', profile.section)
    .eq('is_locked', true)
    
  const validSessions = sessions?.filter(s => !s.batch || s.batch === profile.batch) || []
  
  // 4. Get attendance records for this student
  const { data: attendance } = await supabase
    .from('attendance')
    .select('*')
    .eq('student_id', studentId)
    
  const attendedSessionIds = new Set(
    attendance?.filter(a => a.status === 'present').map(a => a.session_id) || []
  )

  const subjectStats = (subjects || []).map(subject => {
    const subjectSessions = validSessions.filter(s => s.subject_id === subject.id)
    const held = subjectSessions.length
    const attended = subjectSessions.filter(s => attendedSessionIds.has(s.id)).length
    const percentage = held === 0 ? 100 : (attended / held) * 100
    
    // formulas per prompt
    const needed = Math.ceil((0.75 * held - attended) / (1 - 0.75))
    const canMiss = Math.floor((attended - 0.75 * held) / 0.75)

    return {
      ...subject,
      held,
      attended,
      percentage,
      classesNeeded: percentage >= 75 ? 0 : needed,
      classesCanMiss: percentage < 75 ? 0 : canMiss
    }
  })

  // Overall
  const totalHeld = validSessions.length
  const totalAttended = validSessions.filter(s => attendedSessionIds.has(s.id)).length
  const overallPercentage = totalHeld === 0 ? 100 : (totalAttended / totalHeld) * 100
  
  const overallNeeded = Math.ceil((0.75 * totalHeld - totalAttended) / (1 - 0.75))
  const overallCanMiss = Math.floor((totalAttended - 0.75 * totalHeld) / 0.75)

  return {
    profile,
    subjectStats,
    overall: {
      held: totalHeld,
      attended: totalAttended,
      percentage: overallPercentage,
      classesNeeded: overallPercentage >= 75 ? 0 : overallNeeded,
      classesCanMiss: overallPercentage < 75 ? 0 : overallCanMiss
    }
  }
}
