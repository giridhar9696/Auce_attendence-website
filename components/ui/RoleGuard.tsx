import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Profile } from '@/types'

export default async function RoleGuard({ 
  children, 
  allowedRoles 
}: { 
  children: React.ReactNode, 
  allowedRoles: Array<Profile['role']> 
}) {
  const supabase = createClient()
  const { data: { session } } = await supabase.auth.getSession()

  if (!session) {
    redirect('/')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', session.user.id)
    .single()

  if (!profile) {
    redirect('/')
  }

  if (!allowedRoles.includes(profile.role)) {
    if (profile.role === 'student') redirect('/dashboard')
    if (profile.role === 'cr') redirect('/cr')
    if (profile.role === 'faculty_admin' || profile.role === 'super_admin') redirect('/admin')
    redirect('/')
  }

  return <>{children}</>
}
