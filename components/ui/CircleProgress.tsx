'use client';
import { motion, AnimatePresence } from 'framer-motion';

interface Props {
  percentage: number;
  label: string;
  subtext: string;
  isDetailMode: boolean;
  onBack: () => void;
  classesNeeded: number;
  classesCanMiss: number;
}

export function CircleProgress({ percentage, label, subtext, isDetailMode, onBack, classesNeeded, classesCanMiss }: Props) {
  const radius = 120;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;
  // Handle NaN case safely
  const safePercentage = isNaN(percentage) ? 0 : percentage;
  const targetOffset = circumference - (safePercentage / 100) * circumference;
  
  const color = safePercentage >= 75 ? '#000000' : '#ef4444';

  return (
    <div className="flex flex-col items-center w-full">
      <div className="relative flex items-center justify-center w-[280px] h-[280px] mb-4">
        <svg fill="transparent" width="280" height="280" className="-rotate-90">
          <circle cx="140" cy="140" r={radius} stroke="#f3f4f6" strokeWidth={strokeWidth} />
          <motion.circle 
            key={label} // Re-animate when subject changes
            cx="140" cy="140" r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: targetOffset }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className={`text-[32px] font-medium leading-none ${safePercentage < 75 ? 'text-red-500' : 'text-black'}`}>
            {Math.round(safePercentage)}%
          </span>
          <span className="text-[11px] text-gray-500 mt-2 tracking-wider uppercase text-center max-w-[140px] leading-tight flex-wrap">{label}</span>
          <span className="text-sm font-medium mt-1">{subtext}</span>
        </div>
      </div>
      
      <AnimatePresence>
        {isDetailMode && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            className="bg-white/50 backdrop-blur-[16px] border border-black/5 rounded-2xl p-5 w-full max-w-xs shadow-sm flex flex-col gap-3"
          >
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-500">Classes needed for 75%</span>
              <span className="font-medium text-black">{classesNeeded > 0 ? classesNeeded : 0}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-500">Safe to miss</span>
              <span className="font-medium text-black">{classesCanMiss > 0 ? classesCanMiss : 0}</span>
            </div>
            <button 
              onClick={onBack}
              className="mt-4 pt-3 border-t border-black/5 text-xs tracking-wider uppercase text-gray-400 hover:text-black transition-colors w-full text-center font-medium"
            >
              Back to overall
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
