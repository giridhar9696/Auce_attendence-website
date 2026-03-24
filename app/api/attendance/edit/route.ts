/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: Request) {
  try {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { sessionId, edits, reason } = await req.json();

    for (const edit of edits) {
      await supabaseAdmin
        .from('attendance')
        .update({ status: edit.new_status })
        .eq('id', edit.attendance_id);

      await supabaseAdmin
        .from('attendance_edits')
        .insert({
          attendance_id: edit.attendance_id,
          previous_status: edit.previous_status,
          new_status: edit.new_status,
          reason,
          edited_by: session.user.id
        });
    }

    await supabaseAdmin
      .from('sessions')
      .update({ locked_at: new Date().toISOString() })
      .eq('id', sessionId);

    fetch(`${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/api/notifications/notify`, {
      method: 'POST',
      body: JSON.stringify({ sessionId })
    }).catch(console.error);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
