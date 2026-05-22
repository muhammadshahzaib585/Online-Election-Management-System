import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { useToastStore } from '../../stores/toastStore';
import { HCaptcha } from '../../components/shared/HCaptcha';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { logAudit } from '../../lib/utils';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; captcha?: string }>({});

  const { signIn } = useAuthStore();
  const { showToast } = useToastStore();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Show redirect message if available
    const state = location.state as { message?: string } | null;
    if (state?.message) {
      showToast('Authentication Required', state.message, 'info');
      // Clear location state
      window.history.replaceState({}, document.title);
    }
  }, [location]);

  const validate = () => {
    const newErrors: typeof errors = {};
    if (!email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    if (!password) {
      newErrors.password = 'Password is required';
    }
    if (!captchaToken) {
      newErrors.captcha = 'Please complete the security check';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    const { error } = await signIn(email, password);

    if (error) {
      showToast('Login Failed', error.message || 'Invalid email or password', 'error');
      setIsSubmitting(false);
      setCaptchaToken(null); // Force captcha reset
    } else {
      showToast('Welcome Back', 'Logged in successfully.', 'success');
      
      // Get role for redirect
      const profile = useAuthStore.getState().profile;
      await logAudit('login', 'profiles', profile?.id || null, { email });

      if (profile?.role === 'super_admin') {
        navigate('/admin/dashboard', { replace: true });
      } else if (profile?.role === 'creator') {
        navigate('/creator/dashboard', { replace: true });
      } else {
        navigate('/voter/dashboard', { replace: true });
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 animate-page-enter">
      <div className="max-w-md w-full glass-card p-8">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center mx-auto mb-4 text-white font-bold text-xl shadow-lg shadow-indigo-200 dark:shadow-none">
            E
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-white">Sign In</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            Secure Online Election Management System
          </p>
        </div>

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
                  errors.email ? 'border-red-500 focus:ring-red-200' : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-100 dark:focus:ring-indigo-950/20'
                } bg-white dark:bg-slate-800 focus:outline-none focus:ring-4 focus:border-indigo-500 dark:focus:border-indigo-500 transition-all dark:text-white`}
              />
            </div>
            {errors.email && (
              <span className="text-xs text-red-500 mt-1.5 block">{errors.email}</span>
            )}
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 transition-colors"
              >
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <Lock className="w-5 h-5" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`w-full pl-10 pr-10 py-2.5 rounded-xl border ${
                  errors.password ? 'border-red-500 focus:ring-red-200' : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-100 dark:focus:ring-indigo-950/20'
                } bg-white dark:bg-slate-800 focus:outline-none focus:ring-4 focus:border-indigo-500 dark:focus:border-indigo-500 transition-all dark:text-white`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {errors.password && (
              <span className="text-xs text-red-500 mt-1.5 block">{errors.password}</span>
            )}
          </div>

          <div className="flex items-center">
            <input
              id="remember_me"
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
            <label htmlFor="remember_me" className="ml-2 text-sm text-slate-500 dark:text-slate-400 select-none">
              Remember me
            </label>
          </div>

          <div className="pt-2">
            <HCaptcha onVerify={(token) => {
              setCaptchaToken(token);
              setErrors(prev => ({ ...prev, captcha: undefined }));
            }} />
            {errors.captcha && (
              <span className="text-xs text-red-500 mt-1.5 block">{errors.captcha}</span>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-400 text-white font-semibold py-2.5 px-6 rounded-xl transition-all shadow-md shadow-indigo-200 dark:shadow-none hover:shadow-indigo-300 active:scale-[0.98]"
          >
            {isSubmitting ? (
              <div className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Signing In...</span>
              </div>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <p className="text-sm text-slate-500 dark:text-slate-400 text-center mt-6">
          Don't have an account?{' '}
          <Link
            to="/signup"
            className="font-semibold text-indigo-600 hover:text-indigo-500 transition-colors"
          >
            Sign up now
          </Link>
        </p>

        {/* Quick login helper for testing */}
        <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800/80">
          <p className="text-xs text-slate-400 dark:text-slate-500 mb-2 font-semibold text-center uppercase tracking-wide">Quick Credentials for Testing</p>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => { setEmail('admin@election.gov'); setPassword('adminpassword'); }}
              className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 py-1.5 px-2 rounded-lg font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              Admin
            </button>
            <button
              onClick={() => { setEmail('creator@election.gov'); setPassword('creatorpassword'); }}
              className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 py-1.5 px-2 rounded-lg font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              Creator
            </button>
            <button
              onClick={() => { setEmail('voter1@election.gov'); setPassword('voterpassword'); }}
              className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 py-1.5 px-2 rounded-lg font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              Voter
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
