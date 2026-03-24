/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';

export default function ClientCRDashboard({ profile, subjects, todaySessions, recentSessions, crs }: any) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<'add'|'remove'>('add');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  };

  const handleCardClick = async (subject: any) => {
    if (loading) return;
    setLoading(true);

    const isLab = subject.type === 'lab';
    const existingSession = todaySessions.find((s: any) => 
      s.subject_id === subject.id && 
      (s.batch === profile.batch || !isLab) &&
      s.session_type === 'regular'
    );

    if (existingSession) {
      router.push(`/cr/attendance/${existingSession.id}`);
      return;
    }

    try {
      const res = await fetch('/api/sessions/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectId: subject.id,
          section: profile.section,
          batch: isLab ? profile.batch : null,
          date: new Date().toISOString().split('T')[0],
          sessionType: 'regular'
        })
      });
      const data = await res.json();
      if (data.session) {
        router.push(`/cr/attendance/${data.session.id}`);
      } else {
         setLoading(false);
      }
    } catch {
      setLoading(false);
    }
  };

  const crMap = new Map(crs.map((cr: any) => [cr.id, cr.name]));

  const [addSubject, setAddSubject] = useState('');
  const [addDate, setAddDate] = useState(new Date().toISOString().split('T')[0]);
  const [addType, setAddType] = useState('extra');

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addSubject) return;
    setLoading(true);
    const subject = subjects.find((s: any) => s.id === addSubject);
    try {
      const res = await fetch('/api/sessions/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectId: addSubject,
          section: profile.section,
          batch: subject?.type === 'lab' ? profile.batch : null,
          date: addDate,
          sessionType: addType
        })
      });
      const data = await res.json();
      if (data.session) router.push(`/cr/attendance/${data.session.id}`);
    } catch {
      setLoading(false);
    }
  };

  const handleRemoveClass = async (id: string) => {
    if(!confirm("Are you sure?")) return;
    setLoading(true);
    await fetch(`/api/sessions/delete?id=${id}`, { method: 'DELETE' });
    router.refresh();
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#fcfcfc] text-black font-sans pb-20">
      <header className="bg-white/80 backdrop-blur-md border-b sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-medium tracking-tight">Hello..! {profile.name}</h1>
            <p className="text-xs text-gray-500 mt-1">{profile.section} · Batch {profile.batch}</p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
             <span className="bg-black text-white px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-widest uppercase shadow-sm">
               CR
             </span>
             <button onClick={handleLogout} className="text-[11px] uppercase tracking-wider text-red-600 hover:text-red-700 font-medium transition-colors">
               Logout
             </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 mt-10">
        <h2 className="text-[11px] font-semibold tracking-[0.2em] text-gray-400 uppercase mb-5 border-b pb-2">Mark Attendance</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-12">
          {subjects.map((subject: any) => {
            const isLab = subject.type === 'lab';
            const todaySession = todaySessions.find((s: any) => 
               s.subject_id === subject.id && 
               (s.batch === profile.batch || !isLab) && 
               s.session_type === 'regular'
            );
            const lockedByCR = todaySession?.is_locked ? crMap.get(todaySession.locked_by) : null;

            return (
              <div 
                key={subject.id}
                onClick={() => !lockedByCR && handleCardClick(subject)}
                className={`p-5 rounded-2xl border transition-all duration-200 
                  ${lockedByCR ? 'bg-gray-50/50 border-gray-200 opacity-60 cursor-not-allowed' : 'bg-white hover:border-black cursor-pointer hover:shadow-md'}
                `}
              >
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-medium text-lg leading-tight">{subject.name}</h3>
                  {lockedByCR ? (
                    <span className="bg-gray-200 text-gray-600 px-2 py-1 rounded text-[10px] font-medium whitespace-nowrap ml-2">
                      Locked by {String(lockedByCR).split(' ')[0]}
                    </span>
                  ) : (
                    <span className="text-gray-400 text-xs font-mono bg-gray-100 px-2 py-1 rounded border">{subject.code}</span>
                  )}
                </div>
                <p className="text-sm text-gray-500">
                  {isLab ? `Batch ${profile.batch} · 40 students` : `80 students`}
                </p>
              </div>
            );
          })}
        </div>

        <h2 className="text-[11px] font-semibold tracking-[0.2em] text-gray-400 uppercase mb-5 border-b pb-2">Manage</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
           <Link href="/cr/export" className="p-5 rounded-2xl border border-gray-200 bg-white hover:border-black transition-colors flex flex-col justify-center items-center gap-3 group">
              <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} className="text-gray-400 group-hover:text-black transition-colors">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span className="font-medium text-sm text-gray-600 group-hover:text-black transition-colors">Export Report</span>
           </Link>

           <button onClick={() => setIsModalOpen(true)} className="p-5 rounded-2xl border border-gray-200 bg-white hover:border-black transition-colors flex flex-col justify-center items-center gap-3 group">
              <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} className="text-gray-400 group-hover:text-black transition-colors">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              <span className="font-medium text-sm text-gray-600 group-hover:text-black transition-colors">Add / Remove Class</span>
           </button>
        </div>
      </main>

      <div className="max-w-4xl mx-auto px-6 mt-16 pb-8 flex justify-center gap-8 border-t pt-8">
        <button onClick={() => { setModalTab('add'); setIsModalOpen(true); }} className="text-[13px] font-medium text-gray-500 hover:text-black transition-colors">
          + Add extra class today
        </button>
        <button onClick={() => { setModalTab('remove'); setIsModalOpen(true); }} className="text-[13px] font-medium text-gray-500 hover:text-black transition-colors">
          − Remove cancelled class
        </button>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 10, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 10, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl relative border border-black/5"
            >
              <button 
                onClick={() => setIsModalOpen(false)}
                className="absolute top-4 right-4 p-2 text-gray-400 hover:text-black transition-colors"
              >
                ✕
              </button>
              
              <div className="flex gap-6 border-b mb-6 border-gray-100">
                <button 
                  onClick={() => setModalTab('add')}
                  className={`pb-3 text-sm font-medium transition-colors relative ${modalTab === 'add' ? 'text-black' : 'text-gray-400'}`}
                >
                  Add Class
                  {modalTab === 'add' && <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-black rounded-t-full"></div>}
                </button>
                <button 
                  onClick={() => setModalTab('remove')}
                  className={`pb-3 text-sm font-medium transition-colors relative ${modalTab === 'remove' ? 'text-black' : 'text-gray-400'}`}
                >
                  Remove Class
                  {modalTab === 'remove' && <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-black rounded-t-full"></div>}
                </button>
              </div>

              {modalTab === 'add' ? (
                <form onSubmit={handleAddClass} className="flex flex-col gap-5">
                  <div>
                    <label className="text-[10px] font-semibold text-gray-500 uppercase tracking-widest mb-1.5 block">Subject</label>
                    <select required value={addSubject} onChange={e => setAddSubject(e.target.value)} className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-black transition-colors bg-gray-50/50">
                      <option value="">Select a subject...</option>
                      {subjects.map((s:any) => <option key={s.id} value={s.id}>{s.name} {s.type==='lab'?`(Batch ${profile.batch})`:''}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-gray-500 uppercase tracking-widest mb-1.5 block">Date</label>
                    <input type="date" required value={addDate} onChange={e => setAddDate(e.target.value)} className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-black transition-colors bg-gray-50/50" />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-gray-500 uppercase tracking-widest mb-1.5 block">Session Type</label>
                    <div className="flex gap-2">
                       {['regular', 'extra', 'remedial'].map(type => (
                         <button 
                            key={type} type="button" 
                            onClick={() => setAddType(type)}
                            className={`flex-1 py-2 text-sm rounded-xl border capitalize transition-all duration-200 font-medium ${addType === type ? 'border-black bg-black text-white shadow-md' : 'border-gray-200 text-gray-600 bg-white hover:border-gray-300'}`}
                         >
                           {type}
                         </button>
                       ))}
                    </div>
                  </div>
                  <button type="submit" disabled={loading} className="w-full bg-black text-white py-3 rounded-xl mt-4 font-medium hover:bg-gray-800 disabled:opacity-50 transition-colors">
                    {loading ? 'Creating...' : 'Create & Mark'}
                  </button>
                </form>
              ) : (
                <div className="flex flex-col gap-3 max-h-[50vh] overflow-y-auto pr-1">
                  {recentSessions.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-10">No upcoming or recent unlocked sessions.</p>
                  ) : (
                    recentSessions.map((s: any) => (
                      <div key={s.id} className="flex items-center justify-between p-3.5 border border-gray-100 rounded-xl bg-gray-50/40">
                         <div>
                           <p className="text-sm font-medium text-black">{s.subject?.name}</p>
                           <p className="text-[11px] text-gray-500 mt-1 uppercase tracking-wider">{new Date(s.date).toLocaleDateString()} · {s.session_type}</p>
                         </div>
                         <button 
                           onClick={() => handleRemoveClass(s.id)} 
                           disabled={loading}
                           className="text-xs border border-red-200 text-red-600 bg-white hover:bg-red-50 px-3 py-1.5 rounded-lg font-medium transition-colors shadow-sm"
                         >
                           Remove
                         </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
