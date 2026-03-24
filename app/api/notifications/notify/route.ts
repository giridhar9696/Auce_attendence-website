/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { getStudentAttendanceStats } from '@/lib/attendance';
import webpush from 'web-push';
import { Resend } from 'resend';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

if (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_EMAIL) {
  webpush.setVapidDetails(
    process.env.VAPID_EMAIL,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
}

export async function POST(req: Request) {
  try {
    const { sessionId } = await req.json();

    const { data: session } = await supabaseAdmin.from('sessions').select('*').eq('id', sessionId).single();
    if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 });

    let query = supabaseAdmin.from('profiles').select('*').eq('section', session.section).eq('role', 'student');
    if (session.batch) query = query.eq('batch', session.batch);
    
    const { data: students } = await query;
    if (!students || students.length === 0) return NextResponse.json({ success: true });

    for (const student of students) {
        try {
            const stats = await getStudentAttendanceStats(supabaseAdmin as any, student.id);
            const overall = stats.overall.percentage;
            
            if (overall < 75) {
                const message = `Your overall attendance has dropped to ${Math.round(overall)}%. You need ${stats.overall.classesNeeded} more classes to reach the safe zone.`;
                
                await supabaseAdmin.from('notifications').insert({
                   student_id: student.id,
                   type: 'low_attendance',
                   message,
                   is_read: false
                });

                const { data: subs } = await supabaseAdmin.from('push_subscriptions').select('subscription').eq('student_id', student.id);
                if (subs && subs.length > 0) {
                    for (const row of subs) {
                        try {
                           await webpush.sendNotification(row.subscription, JSON.stringify({
                             title: 'Attendance Alert — AUCE',
                             body: message
                           }));
                        } catch {}
                    }
                }

                if (resend && student.email) {
                    await resend.emails.send({
                       from: 'Attendance Portal <onboarding@resend.dev>',
                       to: student.email,
                       subject: 'Attendance Alert — AUCE Portal',
                       html: `<p>Hi ${student.name},</p><p>${message}</p><p>Log in to view subject-wise details:<br>https://auce-attendance.vercel.app</p><p>— AUCE Attendance Portal<br>Andhra University College of Engineering</p>`
                    });
                }
            }
        } catch {}
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
