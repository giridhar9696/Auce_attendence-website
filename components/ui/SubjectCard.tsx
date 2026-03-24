'use client';

interface Props {
  code: string;
  shortName: string;
  percentage: number;
  attended: number;
  total: number;
  isActive: boolean;
  onClick: () => void;
}

export function SubjectCard({ code, shortName, percentage, attended, total, isActive, onClick }: Props) {
  return (
    <button 
      onClick={onClick}
      className={`relative w-full text-left p-4 rounded-xl transition-all duration-200 border bg-white/40 backdrop-blur-sm hover:bg-white/60 group
        ${isActive ? 'border-black shadow-sm bg-white/60' : 'border-gray-200 hover:border-gray-300'}`}
    >
      <div className="flex justify-between items-center">
        <div className="flex flex-col">
          <span className="font-medium text-black">{shortName}</span>
          <span className="text-gray-400 text-[10px] font-mono mt-1">{code}</span>
        </div>
        <div className={`text-sm font-medium ${percentage < 75 ? 'text-red-500' : 'text-gray-500'}`}>
          {isNaN(percentage) ? '0' : Math.round(percentage)}%
        </div>
      </div>
      
      {/* Tooltip on hover using group-hover */}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-20">
        <div className="bg-black text-white text-xs py-1.5 px-3 rounded-lg whitespace-nowrap shadow-lg">
          {shortName} · {isNaN(percentage) ? 0 : Math.round(percentage)}% · {attended}/{total}
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-[5px] border-transparent border-t-black"></div>
        </div>
      </div>
    </button>
  );
}
