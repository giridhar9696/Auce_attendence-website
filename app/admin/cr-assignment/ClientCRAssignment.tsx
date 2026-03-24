/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function ClientCRAssignment({ people, sections }: any) {
  const [selectedSection, setSelectedSection] = useState(sections[0] || '');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleAssignCR = async (id: string, isCR: boolean) => {
    setLoading(true);
    try {
      const res = await fetch('/api/students/assign-cr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action: isCR ? 'remove' : 'assign', section: selectedSection })
      });
      if (!res.ok) {
         const data = await res.json();
         alert(data.error || 'Failed');
      } else {
         router.refresh();
      }
    } catch {
       alert('Server error');
    }
    setLoading(false);
  };

  const sectionPeople = people.filter((p: any) => p.section === selectedSection);

  return (
    <div className="min-h-screen bg-[#fcfcfc] text-black font-sans pb-28">
      <header className="bg-white/80 backdrop-blur-md border-b sticky top-0 z-30 px-6 py-4">
        <div className="flex items-center justify-between max-w-4xl mx-auto w-full">
           <div className="flex items-center gap-4">
               <Link href="/admin" className="text-gray-400 hover:text-black transition-colors bg-gray-50 hover:bg-gray-100 p-2 rounded-lg text-sm border">
                 ← Back
               </Link>
               <div>
                  <h1 className="text-xl font-medium tracking-tight">CR Assignment</h1>
                  <p className="text-[11px] font-bold tracking-widest uppercase text-gray-400 mt-1">Super Admin Resource</p>
               </div>
           </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 mt-10">
         <div className="mb-8 bg-white border border-gray-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
            <div>
               <h2 className="text-sm font-semibold">Select Section</h2>
               <p className="text-[11px] text-gray-500 mt-1">Maximum 2 CRs per section allowed by API.</p>
            </div>
            <select 
              value={selectedSection} 
              onChange={e => setSelectedSection(e.target.value)}
              className="border border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:border-black min-w-[200px] bg-gray-50 transition-colors"
            >
               {sections.map((s: string) => <option key={s} value={s}>{s}</option>)}
            </select>
         </div>

         <div className="bg-white border rounded-2xl overflow-hidden shadow-sm">
           <div className="overflow-x-auto">
             <table className="w-full text-left text-sm whitespace-nowrap">
               <thead className="bg-gray-50/80 text-[10px] uppercase tracking-widest font-bold text-gray-400">
                 <tr>
                   <th className="px-6 py-4 border-b">Roll No</th>
                   <th className="px-6 py-4 border-b">Name</th>
                   <th className="px-6 py-4 border-b">Role</th>
                   <th className="px-6 py-4 border-b text-right">Action</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-gray-100">
                 {sectionPeople.map((person: any) => {
                   const isCR = person.role === 'cr';
                   return (
                     <tr key={person.id} className="hover:bg-gray-50/70 transition-colors">
                       <td className="px-6 py-4 font-mono text-[11px] text-gray-500 bg-gray-50/30">{person.college_id.slice(-3)}</td>
                       <td className="px-6 py-4 font-medium text-black">{person.name}</td>
                       <td className="px-6 py-4">
                         <span className={`px-2.5 py-1 rounded-md border text-[10px] font-bold tracking-widest uppercase shadow-sm ${
                           isCR ? 'bg-black text-white border-black' : 'bg-white text-gray-400 border-gray-200'
                         }`}>
                           {person.role}
                         </span>
                       </td>
                       <td className="px-6 py-4 text-right">
                         <button 
                           onClick={() => handleAssignCR(person.id, isCR)}
                           disabled={loading}
                           className={`px-5 py-2.5 rounded-xl text-[11px] font-semibold tracking-wide uppercase transition-all shadow-sm disabled:opacity-50 ${
                             isCR 
                               ? 'bg-[#FFE5E5] text-[#EF4444] border border-[#EF4444]/20 hover:bg-red-100'
                               : 'bg-white text-black border border-gray-200 hover:border-black hover:bg-gray-50'
                           }`}
                         >
                           {isCR ? 'Remove CR' : 'Assign CR'}
                         </button>
                       </td>
                     </tr>
                   );
                 })}
               </tbody>
             </table>
           </div>
         </div>
      </main>
    </div>
  );
}
