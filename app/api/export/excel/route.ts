/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import * as xlsx from 'xlsx';

export async function GET(req: Request) {
  try {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const scope = searchParams.get('scope') || 'All';
    const subjectId = searchParams.get('subjectId') || 'all';
        const section = searchParams.get('section');

    const { data: profile } = await supabaseAdmin.from('profiles').select('*').eq('id', session.user.id).single();
    if (!profile || (profile.role === 'student')) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const targetSection = profile.role === 'cr' ? profile.section : section;

    const { data: students } = await supabaseAdmin.from('profiles').select('*').eq('role', 'student').eq('section', targetSection).order('college_id');
    const { data: subjects } = await supabaseAdmin.from('subjects').select('*').eq('section', targetSection);
    const { data: sessions } = await supabaseAdmin.from('sessions').select('*').eq('section', targetSection).eq('is_locked', true);
    const { data: attendance } = await supabaseAdmin.from('attendance').select('session_id, student_id, status').eq('status', 'present');

    const targetSubjects = subjectId === 'all' ? subjects : subjects?.filter(s => s.id === subjectId);
    
    let finalSessions = sessions || [];
    if (scope !== 'Full Semester') {
      const monthMap: any = { 'January': 0, 'February': 1, 'March': 2, 'April': 3, 'May': 4 };
      if (monthMap[scope] !== undefined) {
         finalSessions = finalSessions.filter(s => new Date(s.date).getMonth() === monthMap[scope]);
      }
    }

    if (subjectId !== 'all') {
       finalSessions = finalSessions.filter(s => s.subject_id === subjectId);
    }

    const rows = (students || []).map(student => {
       const row: any = {
         'Roll No': student.college_id.slice(-3),
         'Name': student.name,
       };

       let totalHeld = 0;
       let totalAttended = 0;

       (targetSubjects || []).forEach(sub => {
          const subSessions = finalSessions.filter(s => s.subject_id === sub.id && (!s.batch || s.batch === student.batch));
          const subHeld = subSessions.length;
          const subAttended = subSessions.filter(s => attendance?.some(a => a.student_id === student.id && a.session_id === s.id)).length;
          
          if (subjectId === 'all') {
            row[sub.short_name] = subHeld === 0 ? '100%' : `${Math.round((subAttended/subHeld)*100)}%`;
          }
          totalHeld += subHeld;
          totalAttended += subAttended;
       });

       row['Overall %'] = totalHeld === 0 ? 100 : Math.round((totalAttended / totalHeld) * 100);
       return row;
    });

    const worksheet = xlsx.utils.json_to_sheet(rows);
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Attendance');

    const buf = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    return new NextResponse(buf, {
      headers: {
        'Content-Disposition': `attachment; filename="AUCE_${targetSection}_Attendance.xlsx"`,
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      }
    });

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
