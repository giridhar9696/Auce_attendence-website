'use client';

interface Props {
  status: 'present' | 'absent' | null;
  onChange: (status: 'present' | 'absent') => void;
}

export function AttendanceToggle({ status, onChange }: Props) {
  return (
    <div className="flex border rounded-lg bg-gray-50/50 overflow-hidden w-24 h-9 shadow-sm">
      <button
        onClick={() => onChange('present')}
        className={`flex-1 flex items-center justify-center font-medium text-sm transition-colors
          ${status === 'present' ? 'bg-[#22C55E] text-white shadow-inner' : 'hover:bg-green-50 text-gray-400 hover:text-green-600'}`
        }
      >
        P
      </button>
      <div className="w-px bg-gray-200"></div>
      <button
        onClick={() => onChange('absent')}
        className={`flex-1 flex items-center justify-center font-medium text-sm transition-colors
          ${status === 'absent' ? 'bg-[#EF4444] text-white shadow-inner' : 'hover:bg-red-50 text-gray-400 hover:text-red-600'}`
        }
      >
        A
      </button>
    </div>
  );
}
