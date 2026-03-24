import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(req: Request) {
  try {
    const { identifier } = await req.json();
    
    if (!identifier) {
      return NextResponse.json({ error: 'Please enter your phone number or email.' }, { status: 400 });
    }

    // 1. Find profile by phone or email
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .or(`phone.eq.${identifier},email.eq.${identifier},college_id.eq.${identifier}`)
      .single();

    if (profileError || !profile) {
      return NextResponse.json({ error: 'No account found matching this information.' }, { status: 404 });
    }

    const dummyAuthEmail = `${profile.college_id}@auce-portal.edu.in`;

    // 2. Generate recovery link from Supabase Admin
    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'recovery',
      email: dummyAuthEmail,
    });

    if (linkError || !linkData?.properties?.action_link) {
      return NextResponse.json({ error: 'Failed to generate recovery token.' }, { status: 500 });
    }

    let recoveryLink = linkData.properties.action_link;
    
    // Rewrite link to our custom reset-password page (since supabase generates its own hash format)
    // Actually, when the user clicks the Supabase link, it logs them in and redirects them to the site URL.
    // If we want a custom page, we can redirect them to /reset-password by appending redirectTo
    const { data: hostUrlData } = await supabaseAdmin.auth.admin.generateLink({
        type: 'recovery',
        email: dummyAuthEmail,
        options: {
            redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/reset-password`
        }
    });

    if (hostUrlData?.properties?.action_link) {
        recoveryLink = hostUrlData.properties.action_link;
    }

    // 3. Send email to the REAL email from profiles via Resend
    // In local dev without RESEND_API_KEY, we'll just log it.
    if (process.env.RESEND_API_KEY && profile.email) {
        try {
            await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    from: 'Acme <onboarding@resend.dev>', // Required for free tier
                    to: [profile.email],
                    subject: 'Password Recovery - AUCE Portal',
                    html: `<p>Click here to reset your password: <a href="${recoveryLink}">Reset Password</a></p>`
                })
            });
        } catch (e) {
            console.error('Resend failed', e);
        }
    } else {
        console.log('--- RECOVERY LINK (Simulated) ---');
        console.log(`To: ${profile.email || 'No real email'}`);
        console.log(`Link: ${recoveryLink}`);
        console.log('-----------------------------------');
    }

    return NextResponse.json({ success: true, message: 'Recovery link sent (check console in local dev if no Resend key).' });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal server error' }, { status: 500 });
  }
}
