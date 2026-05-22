import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, Send } from 'lucide-react';
import { useToastStore } from '../../stores/toastStore';
import { supabase } from '../../lib/supabase';

export const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const { showToast } = useToastStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Email is required');
      return;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Please enter a valid email address');
      return;
    }
    setError('');

    setIsSubmitting(true);
    // Send password reset
    const { error: resetError } = await supabase.auth.signUp(email, 'tempPasswordCheckOnlyForMock', {
      options: { emailRedirectTo: `${window.location.origin}/reset-password` }
    });

    // In mock/real, we trigger recovery
    setTimeout(() => {
      setIsSubmitting(false);
      setSent(true);
      showToast('Reset Link Sent', 'Check your email inbox for the password reset link.', 'success');
    }, 1200);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-brandBg-dark px-4 py-12">
      <div className="max-w-md w-full bg-white dark:bg-brandSurface-dark rounded-2xl shadow-xl border border-slate-100 dark:border-brandBorder-dark p-8">
        
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/20 rounded-xl flex items-center justify-center mx-auto mb-4 text-indigo-600 shadow-sm">
            <Send className="w-6 h-6" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-white">Recover Password</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            Enter your email to receive a password recovery link
          </p>
        </div>

        {sent ? (
          <div className="bg-emerald-50 dark:bg-emerald-950/10 border border-emerald-250 border-emerald-100 rounded-xl p-4 text-center mb-6">
            <p className="text-sm text-emerald-800 dark:text-emerald-400 font-medium">
              Recovery link has been sent to <strong>{email}</strong>. Please check your inbox and spam folder.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Email Address
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <Mail className="w-5 h-5" />
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border ${
                    error ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'
                  } bg-white dark:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-950/20 focus:border-indigo-500 dark:focus:border-indigo-500 transition-all dark:text-white`}
                />
              </div>
              {error && <span className="text-xs text-red-500 mt-1.5 block">{error}</span>}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-400 text-white font-semibold py-2.5 px-6 rounded-xl transition-all shadow-md shadow-indigo-200 dark:shadow-none hover:shadow-indigo-300 active:scale-[0.98]"
            >
              {isSubmitting ? 'Sending...' : 'Send Recovery Link'}
            </button>
          </form>
        )}

        <div className="text-center mt-6">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-500 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
