/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: Request) {
  try {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { sessionId, records } = await req.json();

    const { error } = await supabaseAdmin.rpc('lock_session_atomic', {
      session_id: sessionId,
      cr_id: session.user.id,
      attendance_records: records
    });

    if (error) {
      if (error.message.includes('already locked')) {
         return NextResponse.json({ conflict: true, error: "Session already locked" }, { status: 409 });
      }
      throw error;
    }

    fetch(`${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/api/notifications/notify`, {
      method: 'POST',
      body: JSON.stringify({ sessionId })
    }).catch(console.error);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
