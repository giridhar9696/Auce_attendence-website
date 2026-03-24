/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CircleProgress } from '@/components/ui/CircleProgress';
import { SubjectCard } from '@/components/ui/SubjectCard';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { createClient } from '@/lib/supabase/client';

export default function ClientDashboard({ stats, profile }: { stats: any, profile: any }) {
  const [activeSubjectId, setActiveSubjectId] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  };

  const activeStats = activeSubjectId 
    ? stats.subjectStats.find((s: any) => s.id === activeSubjectId)
    : stats.overall;

  const label = activeSubjectId ? activeStats.name : 'Overall Attendance';
  const subtext = `${activeStats.attended} / ${activeStats.held} classes`;

  const theories = stats.subjectStats.filter((s: any) => s.type === 'theory');
  const labs = stats.subjectStats.filter((s: any) => s.type === 'lab');

  return (
    <div className="min-h-screen bg-[#fafafa] font-sans text-black relative">
      <div className="absolute inset-0 bg-[#00000002] bg-[radial-gradient(#00000010_1px,transparent_1px)] [background-size:20px_20px] pointer-events-none"></div>
      
      <AlertBanner percentage={stats.overall.percentage} />
      
      <header className="bg-white/80 backdrop-blur-md border-b sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-medium tracking-tight">Hello..! {profile.name}</h1>
            <p className="text-xs text-gray-500 mt-1">{profile.section} · Batch {profile.batch}</p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
             <span className="bg-white text-black px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-widest uppercase border border-gray-200 shadow-sm">
               {profile.role}
             </span>
             <button onClick={handleLogout} className="text-[11px] uppercase tracking-wider text-red-600 hover:text-red-700 font-medium transition-colors">
               Logout
             </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 mt-12 pb-24 relative z-10">
        <div className="flex flex-col md:flex-row gap-12 lg:gap-20">
          
          {/* Left Column - Progress */}
          <div className="w-full md:w-[320px] flex-shrink-0 flex justify-center sticky top-28 h-fit">
             <CircleProgress 
                percentage={activeStats.percentage}
                label={label}
                subtext={subtext}
                isDetailMode={activeSubjectId !== null}
                onBack={() => setActiveSubjectId(null)}
                classesNeeded={activeStats.classesNeeded}
                classesCanMiss={activeStats.classesCanMiss}
             />
          </div>

          {/* Right Column - Subjects */}
          <div className="flex-1 flex flex-col gap-10">
            <section>
              <h2 className="text-[11px] font-semibold tracking-[0.2em] text-gray-400 uppercase mb-5 border-b pb-2">Theory</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {theories.map((subject: any) => (
                  <SubjectCard 
                    key={subject.id}
                    code={subject.code}
                    shortName={subject.short_name}
                    percentage={subject.percentage}
                    attended={subject.attended}
                    total={subject.held}
                    isActive={activeSubjectId === subject.id}
                    onClick={() => setActiveSubjectId(subject.id)}
                  />
                ))}
              </div>
            </section>

            <section>
              <h2 className="text-[11px] font-semibold tracking-[0.2em] text-gray-400 uppercase mb-5 border-b pb-2">Labs</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {labs.map((subject: any) => (
                  <SubjectCard 
                    key={subject.id}
                    code={subject.code}
                    shortName={subject.short_name}
                    percentage={subject.percentage}
                    attended={subject.attended}
                    total={subject.held}
                    isActive={activeSubjectId === subject.id}
                    onClick={() => setActiveSubjectId(subject.id)}
                  />
                ))}
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
