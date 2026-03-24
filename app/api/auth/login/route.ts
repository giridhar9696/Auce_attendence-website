import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: Request) {
  try {
    const { collegeId, password } = await req.json();
    if (!collegeId || collegeId.length !== 12 || !password) {
      return NextResponse.json({ error: 'Invalid ID or password' }, { status: 400 });
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('college_id', collegeId)
      .single();

    if (profileError || !profile) {
      return NextResponse.json({ error: 'ID not recognised.' }, { status: 401 });
    }

    const email = `${collegeId}@auce-portal.edu.in`;

    const supabase = createClient();
    const authRes = await supabase.auth.signInWithPassword({ email, password });

    if (authRes.error) {
       return NextResponse.json({ error: 'Authentication failed.' }, { status: 401 });
    }

    return NextResponse.json({ role: profile.role, success: true });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
