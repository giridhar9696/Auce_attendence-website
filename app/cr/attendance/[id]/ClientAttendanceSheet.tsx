/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AttendanceToggle } from '@/components/ui/AttendanceToggle';
import Link from 'next/link';

export default function ClientAttendanceSheet({ session, students, existingAttendance }: any) {
  const initMap = new Map();
  existingAttendance.forEach((a: any) => initMap.set(a.student_id, a.status));
  
  const [attendance, setAttendance] = useState<Map<string, 'present'|'absent'>>(initMap);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isEditMode, setIsEditMode] = useState(false);
  const [editReason, setEditReason] = useState('');
  const router = useRouter();

  const handleToggle = (studentId: string, status: 'present' | 'absent') => {
    if (session.is_locked && !isEditMode) return;
    const newMap = new Map(attendance);
    newMap.set(studentId, status);
    setAttendance(newMap);
    setErrorMsg('');
  };

  const handleMarkAll = () => {
    if (session.is_locked && !isEditMode) return;
    const newMap = new Map(attendance);
    students.forEach((s: any) => newMap.set(s.id, 'present'));
    setAttendance(newMap);
    setErrorMsg('');
  };

  const handleSubmit = async () => {
    if (attendance.size < students.length) {
      setErrorMsg(`${students.length - attendance.size} students not marked`);
      return;
    }
    setLoading(true);

    try {
      const records = students.map((s:any) => ({ student_id: s.id, status: attendance.get(s.id) }));
      
      const res = await fetch('/api/attendance/mark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: session.id, records })
      });
      
      const data = await res.json();
      if (!res.ok) {
        if (data.conflict) {
          setErrorMsg(`Already submitted by another CR. Please refresh.`);
        } else {
          setErrorMsg(data.error || 'Failed to submit');
        }
        setLoading(false);
        return;
      }
      
      router.push('/cr');
      router.refresh();
    } catch {
      setErrorMsg('Server Error');
      setLoading(false);
    }
  };

  const handleEdit = async () => {
    if (editReason.length < 10) {
      setErrorMsg('Reason must be at least 10 characters');
      return;
    }
    setLoading(true);
    try {
      const edits = students.map((s:any) => {
         const oldStatus = initMap.get(s.id);
         const newStatus = attendance.get(s.id);
         if (oldStatus && newStatus && oldStatus !== newStatus) {
            const attRecord = existingAttendance.find((a:any) => a.student_id === s.id);
            return { attendance_id: attRecord?.id, previous_status: oldStatus, new_status: newStatus };
         }
         return null;
      }).filter(Boolean);

      if (edits.length === 0) {
         setIsEditMode(false);
         setLoading(false);
         return;
      }

      const res = await fetch('/api/attendance/edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: session.id, edits, reason: editReason })
      });

      if (!res.ok) throw new Error('Failed to edit');
      
      router.push('/cr');
      router.refresh();
    } catch {
      setErrorMsg('Server Error');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fcfcfc] pb-28 font-sans text-black relative">
      <header className="bg-white/80 backdrop-blur-md border-b sticky top-0 z-30 px-6 py-4 flex flex-col gap-2">
        <div className="flex items-center justify-between max-w-3xl mx-auto w-full">
           <Link href="/cr" className="text-gray-500 hover:text-black font-medium text-xs tracking-wider uppercase transition-colors flex items-center gap-1.5 border border-transparent hover:border-black/5 px-2 py-1 rounded-md -ml-2">
             <span aria-hidden>←</span> Back
           </Link>
           {session.is_locked ? (
             <span className="bg-gray-100 px-2.5 py-1 rounded-md text-[10px] font-bold tracking-widest uppercase text-gray-500 border shadow-sm">Locked</span>
           ) : (
             <span className="bg-[#DCFCE7] text-[#16A34A] px-2.5 py-1 rounded-md text-[10px] font-bold tracking-widest uppercase border border-[#22C55E]/20 shadow-sm">Unlocked</span>
           )}
        </div>
        <div className="max-w-3xl mx-auto w-full mt-2">
           <h1 className="text-2xl font-semibold tracking-tight leading-none mb-1.5">{session.subject.name}</h1>
           <p className="text-[11px] text-gray-500 font-mono flex items-center gap-2">
             <span className="bg-gray-100 px-1.5 py-0.5 rounded text-gray-600">{session.subject.code}</span>
             <span>{session.section}</span>
             <span>·</span>
             <span>{new Date(session.date).toDateString()}</span>
             {session.session_type !== 'regular' && (
               <>
                 <span>·</span>
                 <span className="capitalize text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded font-mono">{session.session_type}</span>
               </>
             )}
           </p>
           <p className="text-[11px] font-medium tracking-wide uppercase text-gray-400 mt-4">{students.length} students</p>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 mt-8">
         {(!session.is_locked || isEditMode) && (
           <div className="flex justify-between items-center mb-6">
             <button 
               onClick={handleMarkAll}
               className="text-xs border border-black/10 bg-white hover:bg-gray-50 hover:border-black/20 px-4 py-2.5 rounded-lg font-semibold transition-all shadow-sm"
             >
               Mark All Present
             </button>
             {errorMsg && <p className="text-[#EF4444] text-xs font-medium bg-[#FFE5E5] px-3 py-1.5 rounded-md border border-[#EF4444]/20 animate-pulse">{errorMsg}</p>}
           </div>
         )}
         
         <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
           <div className="grid grid-cols-[60px_1fr_120px] sm:grid-cols-[80px_1fr_120px] gap-4 p-4 border-b bg-gray-50/80 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
             <span className="text-center sm:text-left">Roll</span>
             <span>Name</span>
             <span className="text-center">Status</span>
           </div>
           <div className="divide-y divide-gray-100">
             {students.map((student: any) => (
               <div key={student.id} className="grid grid-cols-[60px_1fr_120px] sm:grid-cols-[80px_1fr_120px] gap-4 p-4 items-center hover:bg-gray-50/50 transition-colors">
                 <span className="font-mono text-gray-400 text-xs sm:text-sm text-center sm:text-left bg-gray-50 sm:bg-transparent rounded px-1 py-0.5">{student.college_id.slice(-3)}</span>
                 <span className="font-medium text-sm text-black truncate">{student.name}</span>
                 <div className="flex justify-center">
                   <AttendanceToggle 
                      status={attendance.get(student.id) || null} 
                      onChange={(st) => handleToggle(student.id, st)} 
                   />
                 </div>
               </div>
             ))}
           </div>
         </div>
      </main>

      <div className="fixed bottom-0 left-0 w-full bg-white/95 backdrop-blur-md border-t border-gray-200 p-4 z-40 flex justify-center shadow-[0_-10px_40px_rgba(0,0,0,0.03)]">
        <div className="max-w-3xl w-full flex flex-col sm:flex-row items-center justify-end gap-3">
           {session.is_locked && !isEditMode ? (
             <button 
               onClick={() => setIsEditMode(true)}
               className="bg-black text-white px-8 py-3.5 rounded-xl text-sm font-semibold hover:bg-gray-800 transition-colors w-full sm:w-auto shadow-md"
             >
               Edit Attendance
             </button>
           ) : isEditMode ? (
             <div className="flex w-full gap-3 items-center flex-col sm:flex-row">
               <input 
                 type="text" 
                 placeholder="Reason for edit (min 10 chars)" 
                 value={editReason}
                 onChange={(e) => setEditReason(e.target.value)}
                 className="flex-1 border border-gray-200 rounded-xl px-4 py-3.5 text-sm focus:outline-none focus:border-black bg-gray-50 focus:bg-white transition-colors w-full"
               />
               <button 
                 onClick={handleEdit} disabled={loading}
                 className="bg-black text-white px-8 py-3.5 rounded-xl text-sm font-semibold hover:bg-gray-800 disabled:opacity-50 transition-colors shadow-md w-full sm:w-auto whitespace-nowrap"
               >
                 {loading ? 'Saving...' : 'Confirm Edit'}
               </button>
             </div>
           ) : (
             <button 
               onClick={handleSubmit} disabled={loading}
               className="bg-black text-white px-8 py-3.5 rounded-xl text-sm font-semibold hover:bg-gray-800 disabled:opacity-50 transition-colors w-full sm:w-auto shadow-md"
             >
               {loading ? 'Submitting...' : 'Submit Attendance'}
             </button>
           )}
        </div>
      </div>
    </div>
  );
}
