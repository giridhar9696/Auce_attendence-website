import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(req: Request) {
  try {
    const { collegeId, phone, password } = await req.json();
    
    if (!collegeId || collegeId.length !== 12 || !phone || !password || password.length < 6) {
      return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
    }

    // 1. Verify existence in profiles
    let { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('id, phone')
      .eq('college_id', collegeId)
      .single();

    // SUPER ADMIN BOOTSTRAP: If the default admin doesn't exist at all, create them!
    if (!profile && collegeId === '999999999999') {
        const dummyAuthEmail = `${collegeId}@auce-portal.edu.in`;
        let { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
            email: dummyAuthEmail,
            password: password,
            email_confirm: true,
        });

        let authId = newUser?.user?.id;

        // If user already exists in Auth but not in profiles (from previous failed attempts)
        const errorMessage = (createError?.message || '').toLowerCase();
        if (createError && (errorMessage.includes('already') || errorMessage.includes('registered') || createError.status === 422 || createError.status === 400)) {
            const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
            
            // Check broadly against known emails
            const possibleEmails = [dummyAuthEmail.toLowerCase(), 'admin@auce.ac.in', '999999999999@auce.ac.in'];
            const existingUser = existingUsers.users.find(u => u.email && possibleEmails.includes(u.email.toLowerCase()));
            
            if (existingUser) {
                authId = existingUser.id;
                const updateAttempt = await supabaseAdmin.auth.admin.updateUserById(authId, { password });
                if (updateAttempt.error) {
                    return NextResponse.json({ error: `Failed to reset password for existing auth user: ${updateAttempt.error.message}` }, { status: 500 });
                }
                createError = null;
            } else {
                const availableEmails = existingUsers.users.map(u => u.email).join(', ');
                return NextResponse.json({ error: `Auth Error V3: User exists but wasn't found in list. Available emails: ${availableEmails}. Expected: ${dummyAuthEmail}` }, { status: 500 });
            }
        }

        if (authId && !createError) {
             const { error: insertError } = await supabaseAdmin.from('profiles').insert({
                 id: authId,
                 college_id: '999999999999',
                 name: 'Super Admin',
                 email: 'admin@auce.ac.in',
                 role: 'super_admin',
                 phone: phone
             });
             if (!insertError) {
                 return NextResponse.json({ success: true });
             }
             return NextResponse.json({ error: `Profile Insert Error V3: ${insertError.message}` }, { status: 500 });
        }
        return NextResponse.json({ error: `Auth Error V3: ${createError?.message || 'Failed to bootstrap Super Admin account.'}` }, { status: 500 });
    }

    if (!profile) {
      return NextResponse.json({ error: 'ID not recognised. Make sure you are registered by the admin.' }, { status: 404 });
    }

    if (profile.phone) {
      return NextResponse.json({ error: 'This College ID has already been claimed.' }, { status: 400 });
    }

    // 2. Ensure phone number is not used by anyone else
    const { data: phoneCheck } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('phone', phone)
      .single();
    
    if (phoneCheck) {
      return NextResponse.json({ error: 'This phone number is already associated with another account.' }, { status: 400 });
    }

    // 3. Update Auth user's password OR create one if they were manually seeded
    const dummyAuthEmail = `${collegeId}@auce-portal.edu.in`;
    let userAuthId = profile.id;

    const { error: updateAuthError } = await supabaseAdmin.auth.admin.updateUserById(profile.id, {
        password: password
    });

    // If the auth user doesn't exist (e.g. from manual SQL seed data rather than Admin Upload)
    if (updateAuthError && (updateAuthError.message.includes('User not found') || updateAuthError.status === 404)) {
        const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
            email: dummyAuthEmail,
            password: password,
            email_confirm: true,
        });

        if (createError || !newUser?.user) {
            return NextResponse.json({ error: 'Auth provisioning failed. Please contact admin.' }, { status: 500 });
        }
        userAuthId = newUser.user.id;
    } else if (updateAuthError) {
        return NextResponse.json({ error: 'Failed to set password. Try again.' }, { status: 500 });
    }

    // 4. Save phone number and update ID if newly created
    const { error: updateProfileError } = await supabaseAdmin
      .from('profiles')
      .update({ phone: phone, id: userAuthId })
      .eq('college_id', collegeId);

    if (updateProfileError) {
        return NextResponse.json({ error: 'Failed to update profile details.' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal server error' }, { status: 500 });
  }
}
