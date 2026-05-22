import React, { useState } from 'react';

interface HCaptchaProps {
  onVerify: (token: string) => void;
}

export const HCaptcha: React.FC<HCaptchaProps> = ({ onVerify }) => {
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleCheck = () => {
    if (checked || loading) return;
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setChecked(true);
      onVerify('mock-hcaptcha-token');
    }, 1200);
  };

  return (
    <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 rounded-xl max-w-sm">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleCheck}
          className={`w-6 h-6 rounded border flex items-center justify-center transition-all ${
            checked 
              ? 'bg-emerald-500 border-emerald-500 text-white' 
              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700'
          }`}
          disabled={checked || loading}
        >
          {loading && (
            <div className="w-3.5 h-3.5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          )}
          {checked && (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          )}
        </button>
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300 select-none">
          {loading ? 'Verifying...' : 'I am not a robot'}
        </span>
      </div>
      <div className="flex flex-col items-center select-none">
        <img
          src="https://www.google.com/recaptcha/about/images/reCAPTCHA-logo@2x.png"
          alt="hCaptcha"
          className="h-6 object-contain filter grayscale opacity-60"
        />
        <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">hCaptcha Privacy - Terms</span>
      </div>
    </div>
  );
};
