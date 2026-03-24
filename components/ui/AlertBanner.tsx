'use client';
import { motion, AnimatePresence } from 'framer-motion';

export function AlertBanner({ percentage }: { percentage: number }) {
  return (
    <AnimatePresence>
      {percentage < 75 && (
        <motion.div 
          initial={{ opacity: 0, y: -20, height: 0 }}
          animate={{ opacity: 1, y: 0, height: 'auto' }}
          exit={{ opacity: 0, y: -20, height: 0 }}
          className="bg-[#ffe5e5]/80 backdrop-blur-[16px] border-b border-[#ef4444]/20 px-4 py-3 flex items-center justify-center gap-3 w-full relative z-20"
        >
          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse flex-shrink-0" />
          <span className="text-red-700 text-sm font-medium text-center text-balance">
            Your overall attendance is {Math.round(percentage)}% — below the required 75%. You risk detention.
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
