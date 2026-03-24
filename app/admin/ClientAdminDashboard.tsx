/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UploadZone } from '@/components/ui/UploadZone';
import { motion, AnimatePresence } from 'framer-motion';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';

export default function ClientAdminDashboard({ profile, stats, sectionReports }: any) {
  const router = useRouter();
  const supabase = createClient();
  const isSuperAdmin = profile.role === 'super_admin';

  const [activeSectionReport, setActiveSectionReport] = useState<any>(null);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#fcfcfc] text-black font-sans pb-28 relative">
      <header className="bg-white/80 backdrop-blur-md border-b sticky top-0 z-30 px-6 py-4 flex flex-col gap-2">
        <div className="flex items-center justify-between max-w-6xl mx-auto w-full">
          <div>
            <h1 className="text-xl font-medium tracking-tight">Admin Console</h1>
            <p className="text-xs text-gray-500 mt-1">{profile.name} · {profile.role}</p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
             <span className="bg-black text-white px-2.5 py-1 rounded-md text-[10px] font-bold tracking-widest uppercase shadow-sm">
               Admin
             </span>
             <button onClick={handleLogout} className="text-[11px] uppercase tracking-wider text-red-600 hover:text-red-700 font-bold transition-colors">
               Logout
             </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 mt-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
           {[
             { label: 'Active Sections', value: stats.sections },
             { label: 'Total Students', value: stats.students },
             { label: 'CRs Assigned', value: stats.crs },
             { label: 'Subjects Tracked', value: stats.subjects }
           ].map(stat => (
             <div key={stat.label} className="bg-white border hover:border-black/20 transition-colors rounded-2xl p-6 shadow-sm flex flex-col items-center justify-center text-center">
               <span className="text-3xl font-medium text-black">{stat.value}</span>
               <span className="text-[10px] font-bold tracking-widest text-gray-400 uppercase mt-2">{stat.label}</span>
             </div>
           ))}
        </div>

        {isSuperAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
            <section>
              <h2 className="text-[11px] font-semibold tracking-[0.2em] text-gray-400 uppercase mb-5 border-b pb-2">Upload Roster</h2>
              <UploadZone onUploadComplete={() => router.refresh()} />
            </section>
            
            <section>
              <h2 className="text-[11px] font-semibold tracking-[0.2em] text-gray-400 uppercase mb-5 border-b pb-2">CR Assignment</h2>
              <div className="bg-white border rounded-2xl p-6 shadow-sm hover:border-black/20 transition-colors">
                 <p className="text-sm text-gray-500 mb-6 text-balance leading-relaxed">Assign a student to be a Class Representative. They will gain access to mark attendance for their section.</p>
                 <Link href="/admin/cr-assignment" className="bg-black text-white px-8 py-3.5 rounded-xl text-sm font-semibold hover:bg-gray-800 transition-colors shadow-md inline-block">
                   Manage CRs
                 </Link>
              </div>
            </section>
          </div>
        )}

        <section>
          <div className="flex justify-between items-end border-b border-gray-100 pb-2 mb-5">
            <h2 className="text-[11px] font-semibold tracking-[0.2em] text-gray-400 uppercase">Section Reports</h2>
            <Link href="/cr/export" className="text-[10px] font-bold uppercase tracking-widest text-gray-500 hover:text-black flex items-center gap-1.5 focus:outline-none transition-colors">
              Export All Data <span aria-hidden>→</span>
            </Link>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
             {sectionReports.map((section: any) => (
               <div 
                 key={section.section}
                 onClick={() => setActiveSectionReport(section)}
                 className="bg-white border border-gray-200 rounded-2xl p-5 cursor-pointer hover:border-black transition-colors shadow-sm group"
               >
                 <div className="flex justify-between items-start mb-4">
                    <h3 className="text-lg font-medium">{section.section}</h3>
                 </div>
                 <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Avg Overall</span>
                    <span className="font-semibold">{Math.round(section.avgOverall)}%</span>
                 </div>
                 <div className="flex justify-between text-sm mt-1">
                    <span className="text-gray-500">Below 75%</span>
                    <span className={`font-semibold ${section.below75 > 0 ? 'text-[#EF4444]' : 'text-gray-900'}`}>{section.below75}</span>
                 </div>
               </div>
             ))}
          </div>
        </section>
      </main>

      <AnimatePresence>
        {activeSectionReport && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-black/20 backdrop-blur-sm"
            onClick={() => setActiveSectionReport(null)}
          >
            <motion.div 
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="w-full max-w-2xl bg-[#fcfcfc] h-full shadow-[0_0_40px_rgba(0,0,0,0.1)] overflow-y-auto border-l"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 border-b sticky top-0 bg-white/95 backdrop-blur-md z-10 flex justify-between items-center px-8">
                 <div>
                   <h2 className="text-2xl font-semibold tracking-tight">{activeSectionReport.section} Report</h2>
                   <p className="text-sm text-gray-500 mt-1">{activeSectionReport.students.length} students enrolled</p>
                 </div>
                 <button onClick={() => setActiveSectionReport(null)} className="text-gray-400 hover:text-black font-medium transition-colors p-2 text-xl font-mono">✕</button>
              </div>
              
              <div className="p-8">
                 <div className="border border-gray-200 bg-white rounded-2xl overflow-hidden shadow-sm">
                   <table className="w-full text-left text-sm border-collapse">
                     <thead className="text-[10px] font-bold tracking-widest text-gray-400 uppercase bg-gray-50/50">
                       <tr>
                         <th className="px-5 py-4 border-b border-gray-200">Roll No</th>
                         <th className="px-5 py-4 border-b border-gray-200">Name</th>
                         <th className="px-5 py-4 border-b border-gray-200 text-right">Overall %</th>
                       </tr>
                     </thead>
                     <tbody className="divide-y divide-gray-100">
                       {activeSectionReport.students.map((student: any) => (
                         <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                           <td className="px-5 py-3.5 font-mono text-gray-500 text-[11px]">{student.college_id.slice(-3)}</td>
                           <td className="px-5 py-3.5 font-medium truncate max-w-[200px]">{student.name}</td>
                           <td className="px-5 py-3.5 text-right flex justify-end">
                             <span className={`px-2 py-1 rounded text-xs font-semibold border ${student.overall < 75 ? 'bg-[#FFE5E5] text-[#EF4444] border-[#EF4444]/20' : 'bg-gray-50 text-black border-gray-200'}`}>
                               {Math.round(student.overall)}%
                             </span>
                           </td>
                         </tr>
                       ))}
                     </tbody>
                   </table>
                 </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
