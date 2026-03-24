/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: Request) {
  try {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { data: profile } = await supabase.from('profiles').select('role').eq('id', session.user.id).single();
    if (profile?.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const { students } = await req.json();
    let inserted = 0;
    const skipReasons: string[] = [];

    for (const student of students) {
      try {
        // Check if profile exists
        const { data: existingProfile } = await supabaseAdmin
          .from('profiles')
          .select('id')
          .eq('college_id', student.college_id)
          .single();

        let authId = existingProfile?.id;

        if (!authId) {
           // Create new auth user
           const email = `${student.college_id}@auce-portal.edu.in`;
           const password = `AUCE!${student.college_id}!Secure2026`;
           const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
             email,
             password,
             email_confirm: true,
           });
           if (!createError && newUser?.user) {
             authId = newUser.user.id;
           } else {
             skipReasons.push(`Row ${student.college_id}: Failed to create Auth user - ${createError?.message}`);
             continue; // Skip if auth creation fails
           }
        }

        const { error } = await supabaseAdmin.from('profiles').upsert({
          id: authId,
          college_id: student.college_id,
          name: student.name,
          email: student.email,
          section: student.section,
          batch: student.batch,
          role: 'student'
        }, { onConflict: 'college_id' });

        if (error) {
            skipReasons.push(`Row ${student.college_id}: Insert error - ${error.message}`);
        } else {
            inserted++;
        }
      } catch (e: any) {
        skipReasons.push(`Row ${student.college_id}: Code exception - ${e.message}`);
      }
    }

    return NextResponse.json({ inserted, skipReasons });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
