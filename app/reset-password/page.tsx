'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { createClient } from '@/lib/supabase/client'; // Assuming client file is created, wait I need to check if there is one.

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    // Listen for auth state change to verify they arrived via recovery link
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event) => {
      if (event === 'PASSWORD_RECOVERY') {
        // Ready to reset
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [supabase.auth]);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
    }
    setLoading(true);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: password
      });

      if (updateError) {
        setError(updateError.message || 'Failed to update password');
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
          <div className="w-16 h-16 rounded-full bg-black flex items-center justify-center text-white font-bold text-xl mb-6">
            AUCE
          </div>
          
          <h1 className="text-2xl font-semibold mb-1">Set New Password</h1>
          <p className="text-sm text-gray-500 mb-8 text-center text-balance">Please enter your new password</p>

          {success ? (
              <div className="w-full bg-green-50 text-green-600 p-4 rounded-lg text-center font-medium shadow-sm mb-4 border border-green-200">
                  Password updated! Redirecting to login...
              </div>
          ) : (
            <form onSubmit={handleReset} className="w-full flex flex-col gap-4">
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
                disabled={password.length < 6 || loading}
                className="w-full bg-black text-white py-3 rounded-lg font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
              >
                {loading ? 'Updating...' : 'Set Password'}
              </button>
            </form>
          )}

        </div>
      </motion.div>
    </div>
  );
}
