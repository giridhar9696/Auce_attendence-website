/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: Request) {
  try {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { subjectId, section, batch, date, sessionType } = await req.json();

    const { data, error } = await supabase
      .from('sessions')
      .insert({
        subject_id: subjectId,
        section,
        batch: batch || null,
        date,
        session_type: sessionType || 'regular',
        created_by: session.user.id,
        is_locked: false
      })
      .select()
      .single();

    if (error) throw error;
    
    return NextResponse.json({ session: data });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
