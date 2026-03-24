/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export async function GET(req: Request) {
  try {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const scope = searchParams.get('scope') || 'Full Semester';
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

    const doc = new jsPDF();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("AUCE — Attendance Report", 14, 20);
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Section: ${targetSection} | Scope: ${scope} | Generated: ${new Date().toDateString()}`, 14, 28);

    const head = [['Roll No', 'Name', ...(subjectId === 'all' ? (targetSubjects?.map(s => s.short_name) || []) : []), 'Overall %']];
    
    const body = (students || []).map(student => {
       const row: any[] = [student.college_id.slice(-3), student.name];

       let totalHeld = 0;
       let totalAttended = 0;

       (targetSubjects || []).forEach(sub => {
          const subSessions = finalSessions.filter(s => s.subject_id === sub.id && (!s.batch || s.batch === student.batch));
          const subHeld = subSessions.length;
          const subAttended = subSessions.filter(s => attendance?.some(a => a.student_id === student.id && a.session_id === s.id)).length;
          
          if (subjectId === 'all') {
            row.push(subHeld === 0 ? '100%' : `${Math.round((subAttended/subHeld)*100)}%`);
          }
          totalHeld += subHeld;
          totalAttended += subAttended;
       });

       const overall = totalHeld === 0 ? 100 : Math.round((totalAttended / totalHeld) * 100);
       row.push(`${overall}% ${overall < 75 ? '(!)' : ''}`);
       return row;
    });

    autoTable(doc, {
      head,
      body,
      startY: 35,
      theme: 'grid',
      styles: { fontSize: 8, font: "helvetica" },
      headStyles: { fillColor: [0, 0, 0], textColor: 255 },
      bodyStyles: { textColor: 50 },
      didParseCell: function (data) {
        // Highlight rows below 75% red
        if (data.row.raw) {
           const overallStr = (data.row.raw as string[])[(data.row.raw as string[]).length - 1] as string;
           if (overallStr.includes('(!)')) {
              data.cell.styles.textColor = [220, 38, 38];
           }
        }
      }
    });

    // Page footer
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text("Andhra University College of Engineering · Attendance Portal", 14, doc.internal.pageSize.height - 10);
    }

    const buf = doc.output('arraybuffer');

    return new NextResponse(buf, {
      headers: {
        'Content-Disposition': `attachment; filename="AUCE_${targetSection}_Attendance.pdf"`,
        'Content-Type': 'application/pdf'
      }
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
