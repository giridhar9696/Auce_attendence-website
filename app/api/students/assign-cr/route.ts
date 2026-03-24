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

    const { id, action, section } = await req.json();

    if (action === 'assign') {
      const { count } = await supabaseAdmin.from('profiles').select('*', { count: 'exact', head: true }).eq('section', section).eq('role', 'cr');
      if (count && count >= 2) return NextResponse.json({ error: 'Maximum 2 CRs allowed per section' }, { status: 400 });
      
      await supabaseAdmin.from('profiles').update({ role: 'cr' }).eq('id', id);
    } else {
      await supabaseAdmin.from('profiles').update({ role: 'student' }).eq('id', id);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
