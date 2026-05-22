import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, CheckCircle2, ArrowRight } from 'lucide-react';
import { useToastStore } from '../../stores/toastStore';

export const VerifyEmail: React.FC = () => {
  const [resending, setResending] = useState(false);
  const [sent, setSent] = useState(false);
  const { showToast } = useToastStore();

  const handleResend = () => {
    setResending(true);
    // Mock resending verification email
    setTimeout(() => {
      setResending(false);
      setSent(true);
      showToast('Email Sent', 'Verification link has been resent to your inbox.', 'success');
      setTimeout(() => setSent(false), 5000);
    }, 1500);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-brandBg-dark px-4 py-12">
      <div className="max-w-md w-full bg-white dark:bg-brandSurface-dark rounded-2xl shadow-xl border border-slate-100 dark:border-brandBorder-dark p-8 text-center">
        
        {/* Animated Envelope Container */}
        <div className="relative w-24 h-24 bg-indigo-50 dark:bg-indigo-950/20 rounded-full flex items-center justify-center mx-auto mb-6">
          <Mail className="w-12 h-12 text-indigo-600 animate-bounce" />
          {sent && (
            <span className="absolute bottom-1 right-1 bg-emerald-500 text-white rounded-full p-1 border-2 border-white dark:border-slate-800">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          )}
        </div>

        <h2 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-white">Verify Your Email</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-4 leading-relaxed max-w-sm mx-auto">
          We have sent a verification link to your email address. Please click on the link in the email to activate your account.
        </p>

        <div className="mt-8 space-y-3">
          <button
            onClick={handleResend}
            disabled={resending || sent}
            className={`w-full font-semibold py-2.5 px-6 rounded-xl transition-all ${
              sent 
                ? 'bg-emerald-550 bg-emerald-500 text-white cursor-default'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white disabled:bg-indigo-400'
            } shadow-md shadow-indigo-150 dark:shadow-none active:scale-[0.98]`}
          >
            {resending ? (
              <div className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Sending...</span>
              </div>
            ) : sent ? (
              'Email Resent Successfully!'
            ) : (
              'Resend Verification Email'
            )}
          </button>

          <Link
            to="/login"
            className="w-full flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold py-2.5 px-6 rounded-xl transition-all"
          >
            <span>Proceed to Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};
