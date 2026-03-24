'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

export default function Signup() {
  const [collegeId, setCollegeId] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 12);
    setCollegeId(val);
    setError('');
  };

  const handlePhoneInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 15);
    setPhone(val);
    setError('');
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (collegeId.length !== 12 || phone.length < 10 || password.length < 6) {
        setError('Please fill all fields correctly. Password must be at least 6 characters.');
        return;
    }
    setLoading(true);

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collegeId, phone, password })
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Signup failed');
        setLoading(false);
        return;
      }

      setSuccess(true);
      setTimeout(() => {
          router.push('/');
      }, 2000);

    } catch {
      setError('An error occurred. Please try again.');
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
          <div className="w-24 h-24 mb-4 flex items-center justify-center relative hover:scale-105 transition-transform">
            <img 
               src="/au_pi.png" 
               alt="Andhra University Emblem" 
               className="w-full h-full object-contain drop-shadow-lg"
            />
          </div>
          
          <h1 className="text-lg font-bold uppercase tracking-widest text-black/90 mb-0.5 text-center">Andhra University</h1>
          <h2 className="text-[9px] font-semibold tracking-[0.2em] text-[#EF4444] uppercase mb-8">College of Engineering</h2>

          <h3 className="text-2xl font-semibold mb-1">Claim Account</h3>
          <p className="text-sm text-gray-500 mb-8 text-center text-balance">Set your phone number and password</p>

          {success ? (
              <div className="w-full bg-green-50 text-green-600 p-4 rounded-lg text-center font-medium shadow-sm mb-4 border border-green-200">
                  Account successfully created! Redirecting to login...
              </div>
          ) : (
            <form onSubmit={handleSignup} className="w-full flex flex-col gap-4">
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
                  type="text" 
                  inputMode="tel"
                  maxLength={15}
                  value={phone}
                  onChange={handlePhoneInput}
                  placeholder="Phone Number"
                  className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-black font-mono transition-colors bg-white/50 backdrop-blur-sm ${error ? 'border-red-500 bg-red-50/50' : 'border-gray-200'}`}
                />
              </div>
              
              <div className="flex flex-col gap-2">
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  placeholder="New Password"
                  className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-black font-mono transition-colors bg-white/50 backdrop-blur-sm ${error ? 'border-red-500 bg-red-50/50' : 'border-gray-200'}`}
                />
                <div className="min-h-[20px] flex flex-col mt-1">
                  {error && <span className="text-xs text-red-500 pl-1 animate-fade-in">{error}</span>}
                </div>
              </div>

              <button 
                type="submit" 
                disabled={collegeId.length !== 12 || phone.length < 10 || password.length < 6 || loading}
                className="w-full bg-black text-white py-3 rounded-lg font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
              >
                {loading ? 'Processing...' : 'Complete Signup'}
              </button>
            </form>
          )}

          <div className="w-full text-center mt-6 text-sm text-gray-500">
             <button type="button" onClick={() => router.push('/')} className="hover:text-black hover:underline transition-colors">Back to Login</button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
