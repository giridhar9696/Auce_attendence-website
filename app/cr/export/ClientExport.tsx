/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import { useState } from 'react';
import Link from 'next/link';

export default function ClientExport({ profile, subjects, allSections }: any) {
  const [scope, setScope] = useState('Full Semester');
  const [subjectId, setSubjectId] = useState('all');
  const [audit, setAudit] = useState(false);
  const isAdmin = profile.role === 'super_admin' || profile.role === 'faculty_admin';
  const [section, setSection] = useState(isAdmin ? allSections[0] || '' : profile.section);

  const handleExport = (type: 'pdf' | 'excel') => {
    const params = new URLSearchParams({
      scope,
      subjectId,
      audit: audit.toString(),
      section
    });
    
    window.location.href = `/api/export/${type}?${params.toString()}`;
  };

  return (
    <div className="min-h-screen bg-[#fcfcfc] text-black font-sans pb-28">
      <header className="bg-white/80 backdrop-blur-md border-b sticky top-0 z-30 px-6 py-4">
         <div className="flex items-center gap-4 max-w-4xl mx-auto w-full">
            <Link href={isAdmin ? "/admin" : "/cr"} className="text-gray-400 hover:text-black transition-colors bg-gray-50 hover:bg-gray-100 p-2 rounded-lg text-sm border shadow-sm">
               ← Back
            </Link>
            <div>
               <h1 className="text-xl font-medium tracking-tight">Export Reports</h1>
               <p className="text-[11px] font-bold text-gray-400 tracking-widest uppercase mt-1">Download attendance data</p>
            </div>
         </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 mt-10">
        <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-sm">
          {isAdmin && (
            <div className="mb-6">
              <h3 className="text-[10px] font-bold tracking-widest uppercase text-gray-400 mb-3">Section Filter</h3>
              <select value={section} onChange={e => setSection(e.target.value)} className="w-full sm:w-64 border border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:border-black bg-gray-50 transition-colors">
                {allSections.map((s: string) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          )}

          <div className="mb-6">
            <h3 className="text-[10px] font-bold tracking-widest uppercase text-gray-400 mb-3">Time Scope</h3>
            <div className="flex flex-wrap gap-2">
              {['Full Semester', 'January', 'February', 'March', 'April'].map(opt => (
                <button 
                  key={opt} onClick={() => setScope(opt)}
                  className={`px-4 py-2 rounded-lg text-sm transition-all border font-medium ${scope === opt ? 'bg-black border-black text-white shadow-md' : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'}`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-[10px] font-bold tracking-widest uppercase text-gray-400 mb-3">Subject</h3>
            <div className="flex flex-wrap gap-2">
              <button 
                onClick={() => setSubjectId('all')}
                className={`px-4 py-2 rounded-lg text-sm transition-all border font-medium ${subjectId === 'all' ? 'bg-black border-black text-white shadow-md' : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'}`}
              >
                All Subjects
              </button>
              {subjects.map((sub: any) => (
                <button 
                  key={sub.id} onClick={() => setSubjectId(sub.id)}
                  className={`px-4 py-2 rounded-lg text-sm transition-all border font-medium ${subjectId === sub.id ? 'bg-black border-black text-white shadow-md' : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'}`}
                >
                  {sub.short_name}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-10">
            <h3 className="text-[10px] font-bold tracking-widest uppercase text-gray-400 mb-3">Report Detail</h3>
            <div className="flex flex-wrap gap-2">
              <button 
                onClick={() => setAudit(false)}
                className={`px-4 py-2 rounded-lg text-sm transition-all border font-medium ${!audit ? 'bg-black border-black text-white shadow-md' : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'}`}
              >
                Standard Summary
              </button>
              <button 
                onClick={() => setAudit(true)}
                className={`px-4 py-2 rounded-lg text-sm transition-all border font-medium ${audit ? 'bg-black border-black text-white shadow-md' : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'}`}
              >
                With Audit Reasons
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 border-t pt-8">
            <button 
              onClick={() => handleExport('pdf')}
              className="flex-1 flex justify-center items-center gap-2 bg-[#EF4444] text-white py-4 rounded-xl text-sm font-semibold hover:bg-red-600 transition-colors shadow-md"
            >
              Export as PDF
            </button>
            <button 
              onClick={() => handleExport('excel')}
              className="flex-1 flex justify-center items-center gap-2 bg-[#16A34A] text-white py-4 rounded-xl text-sm font-semibold hover:bg-green-700 transition-colors shadow-md"
            >
              Export as Excel (.xlsx)
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
