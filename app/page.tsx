'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

export default function Login() {
    const [collegeId, setCollegeId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);
  const [roleHint, setRoleHint] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Clear role hint when changing input size
  useEffect(() => {
    if (collegeId.length < 12) {
      setRoleHint('');
    }
  }, [collegeId]);

  const handleInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 12);
    setCollegeId(val);
    setError(false);

    if (val.length === 12) {
      try {
        const res = await fetch(`/api/auth/hint?id=${val}`);
        if (res.ok) {
          const { role } = await res.json();
          setRoleHint(`Detected Role: ${role.replace('_', ' ')}`);
        } else {
          setRoleHint('ID not found');
        }
      } catch {
        setRoleHint('');
      }
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (collegeId.length !== 12 || !password) return;
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collegeId, password })
      });

      if (!res.ok) {
        setError(true);
        setLoading(false);
        return;
      }

      const data = await res.json();
      if (data.role === 'student') router.push('/dashboard');
      else if (data.role === 'cr') router.push('/cr');
      else router.push('/admin');

    } catch {
      setError(true);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-white relative overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_800px_at_100%_200px,#f0f0f0,transparent)] opacity-50"></div>
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={error ? { opacity: 1, scale: 1, x: [-4, 4, -4, 4, 0] } : { opacity: 1, scale: 1 }}
        transition={error ? { duration: 0.4 } : { duration: 0.5 }}
        className="relative z-10 w-full max-w-sm mx-4"
      >
        <div className="bg-white/5 backdrop-blur-[16px] border border-black/10 shadow-xl rounded-2xl p-8 flex flex-col items-center">
          <div className="w-28 h-28 mb-4 flex items-center justify-center relative">
            <img 
               src="/au_pi.png" 
               alt="Andhra University Emblem" 
               className="w-full h-full object-contain drop-shadow-lg"
            />
          </div>
          
          <h1 className="text-2xl font-bold uppercase tracking-widest text-black/90 mb-1 text-center">Andhra University</h1>
          <h2 className="text-[11px] font-semibold tracking-[0.2em] text-[#EF4444] uppercase mb-2">College of Engineering</h2>
          <p className="text-xs text-gray-500 mb-8 text-center font-medium bg-gray-50 px-4 py-1.5 rounded-full border">Attendance Portal</p>

          <form onSubmit={handleLogin} className="w-full flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <input 
                type="text" 
                inputMode="numeric"
                maxLength={12}
                value={collegeId}
                onChange={handleInput}
                placeholder="12-digit College ID"
                className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-black font-mono transition-colors bg-white/50 backdrop-blur-sm ${error ? 'border-red-500 bg-red-50/50' : 'border-gray-200'}`}
              />
            </div>
            
            <div className="flex flex-col gap-2">
              <input 
                type="password" 
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(false); }}
                placeholder="Password"
                className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-black font-mono transition-colors bg-white/50 backdrop-blur-sm ${error ? 'border-red-500 bg-red-50/50' : 'border-gray-200'}`}
              />
              <div className="min-h-[20px] flex flex-col mt-1">
                {roleHint && !error && <span className="text-xs text-gray-500 pl-1 capitalize">{roleHint}</span>}
                {error && <span className="text-xs text-red-500 pl-1 animate-fade-in">Invalid ID or password. Try again.</span>}
              </div>
            </div>

            <button 
              type="submit" 
              disabled={collegeId.length !== 12 || !password || loading}
              className="w-full bg-black text-white py-3 rounded-lg font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 mt-2"
            >
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <div className="w-full flex justify-between items-center mt-6 text-sm text-gray-500">
            <button type="button" onClick={() => router.push('/signup')} className="hover:text-black hover:underline transition-colors">Sign Up</button>
            <button type="button" onClick={() => router.push('/forgot-password')} className="hover:text-black hover:underline transition-colors">Forgot Password?</button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
