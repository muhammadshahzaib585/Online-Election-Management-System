import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { useToastStore } from '../../stores/toastStore';
import { HCaptcha } from '../../components/shared/HCaptcha';
import { User, Mail, Phone, Lock, Building, FileText, ArrowRight, ArrowLeft, Check } from 'lucide-react';
import { logAudit } from '../../lib/utils';

export const SignupPage: React.FC = () => {
  const [step, setStep] = useState(1);
  
  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'voter' | 'creator'>('voter');
  
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [purpose, setPurpose] = useState('');
  
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { signUp } = useAuthStore();
  const { showToast } = useToastStore();
  const navigate = useNavigate();

  const validateStep1 = () => {
    const errs: Record<string, string> = {};
    if (!email) {
      errs.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      errs.email = 'Please enter a valid email address';
    }
    if (!password) {
      errs.password = 'Password is required';
    } else if (password.length < 6) {
      errs.password = 'Password must be at least 6 characters';
    }
    if (password !== confirmPassword) {
      errs.confirmPassword = 'Passwords do not match';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep2 = () => {
    const errs: Record<string, string> = {};
    if (!fullName) errs.fullName = 'Full Name is required';
    if (!phone) errs.phone = 'Phone number is required';
    
    if (role === 'creator') {
      if (!organization) errs.organization = 'Organization is required';
      if (!purpose) errs.purpose = 'Election purpose is required';
    }
    if (!captchaToken) errs.captcha = 'Please complete the security check';
    
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (validateStep1()) {
      setStep(2);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep2()) return;

    setIsSubmitting(true);
    
    const metadata = {
      full_name: fullName,
      phone,
      role,
      organization: role === 'creator' ? organization : 'Independent',
      purpose: role === 'creator' ? purpose : 'Voter Access',
    };

    const { error } = await signUp(email, password, metadata, captchaToken!);

    if (error) {
      showToast('Signup Failed', error.message || 'An error occurred during registration', 'error');
      setIsSubmitting(false);
      setCaptchaToken(null); // Reset captcha
    } else {
      showToast(
        role === 'creator' ? 'Request Submitted' : 'Registration Successful',
        role === 'creator' 
          ? 'Your request has been submitted for admin approval.' 
          : 'Please check your email to verify your account.',
        'success'
      );
      
      await logAudit('user_signup', 'profiles', null, { email, role });
      navigate('/verify-email');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 animate-page-enter">
      <div className="max-w-md w-full glass-card p-8">
        
        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className={`flex items-center justify-center w-8 h-8 rounded-full font-semibold text-sm transition-all ${
            step >= 1 ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
          }`}>
            {step > 1 ? <Check className="w-4 h-4" /> : '1'}
          </div>
          <div className={`h-1 w-12 rounded transition-all ${step > 1 ? 'bg-indigo-600' : 'bg-slate-100 dark:bg-slate-800'}`} />
          <div className={`flex items-center justify-center w-8 h-8 rounded-full font-semibold text-sm transition-all ${
            step === 2 ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
          }`}>
            '2'
          </div>
        </div>

        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-white">Create Account</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            Step {step} of 2: {step === 1 ? 'Account Setup' : 'Profile Details'}
          </p>
        </div>

        {step === 1 ? (
          /* STEP 1 FORM */
          <div className="space-y-6">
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
                    errors.email ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'
                  } bg-white dark:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-950/20 focus:border-indigo-500 dark:focus:border-indigo-500 transition-all dark:text-white`}
                />
              </div>
              {errors.email && <span className="text-xs text-red-500 mt-1.5 block">{errors.email}</span>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <Lock className="w-5 h-5" />
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border ${
                    errors.password ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'
                  } bg-white dark:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-950/20 focus:border-indigo-500 dark:focus:border-indigo-500 transition-all dark:text-white`}
                />
              </div>
              {errors.password && <span className="text-xs text-red-500 mt-1.5 block">{errors.password}</span>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Confirm Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <Lock className="w-5 h-5" />
                </span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border ${
                    errors.confirmPassword ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'
                  } bg-white dark:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-950/20 focus:border-indigo-500 dark:focus:border-indigo-500 transition-all dark:text-white`}
                />
              </div>
              {errors.confirmPassword && (
                <span className="text-xs text-red-500 mt-1.5 block">{errors.confirmPassword}</span>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                I want to register as:
              </label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setRole('voter')}
                  className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all ${
                    role === 'voter'
                      ? 'border-indigo-600 bg-indigo-50/30 dark:bg-indigo-950/10 text-indigo-600 dark:text-indigo-400'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-300'
                  }`}
                >
                  <User className="w-6 h-6 mb-2" />
                  <span className="font-semibold text-sm">Voter</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('creator')}
                  className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all ${
                    role === 'creator'
                      ? 'border-indigo-600 bg-indigo-50/30 dark:bg-indigo-950/10 text-indigo-600 dark:text-indigo-400'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-300'
                  }`}
                >
                  <Building className="w-6 h-6 mb-2" />
                  <span className="font-semibold text-sm">Election Creator</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2.5 px-6 rounded-xl transition-all shadow-md shadow-indigo-200 dark:shadow-none hover:shadow-indigo-300 active:scale-[0.98]"
            >
              <span>Next Step</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          /* STEP 2 FORM */
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Full Name
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <User className="w-5 h-5" />
                </span>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="John Doe"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border ${
                    errors.fullName ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'
                  } bg-white dark:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-950/20 focus:border-indigo-500 dark:focus:border-indigo-500 transition-all dark:text-white`}
                />
              </div>
              {errors.fullName && <span className="text-xs text-red-500 mt-1.5 block">{errors.fullName}</span>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Phone Number
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <Phone className="w-5 h-5" />
                </span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border ${
                    errors.phone ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'
                  } bg-white dark:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-950/20 focus:border-indigo-500 dark:focus:border-indigo-500 transition-all dark:text-white`}
                />
              </div>
              {errors.phone && <span className="text-xs text-red-500 mt-1.5 block">{errors.phone}</span>}
            </div>

            {role === 'creator' && (
              <>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Organization / Institution
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                      <Building className="w-5 h-5" />
                    </span>
                    <input
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="Apex University"
                      className={`w-full pl-10 pr-4 py-2.5 rounded-xl border ${
                        errors.organization ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'
                      } bg-white dark:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-950/20 focus:border-indigo-500 dark:focus:border-indigo-500 transition-all dark:text-white`}
                    />
                  </div>
                  {errors.organization && (
                    <span className="text-xs text-red-500 mt-1.5 block">{errors.organization}</span>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Election Purpose
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 pt-3 items-start flex text-slate-400">
                      <FileText className="w-5 h-5" />
                    </span>
                    <textarea
                      value={purpose}
                      onChange={(e) => setPurpose(e.target.value)}
                      placeholder="Explain what type of elections you intend to host..."
                      rows={3}
                      className={`w-full pl-10 pr-4 py-2.5 rounded-xl border ${
                        errors.purpose ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'
                      } bg-white dark:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-950/20 focus:border-indigo-500 dark:focus:border-indigo-500 transition-all dark:text-white`}
                    />
                  </div>
                  {errors.purpose && <span className="text-xs text-red-500 mt-1.5 block">{errors.purpose}</span>}
                </div>
              </>
            )}

            <div>
              <HCaptcha onVerify={(token) => {
                setCaptchaToken(token);
                setErrors(prev => ({ ...prev, captcha: '' }));
              }} />
              {errors.captcha && <span className="text-xs text-red-500 mt-1.5 block">{errors.captcha}</span>}
            </div>

            <div className="flex gap-4 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-1/2 flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold py-2.5 px-6 rounded-xl transition-all active:scale-[0.98]"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-1/2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-400 text-white font-semibold py-2.5 px-6 rounded-xl transition-all shadow-md shadow-indigo-200 dark:shadow-none hover:shadow-indigo-300 active:scale-[0.98]"
              >
                {isSubmitting ? 'Registering...' : 'Register'}
              </button>
            </div>
          </form>
        )}

        <p className="text-sm text-slate-500 dark:text-slate-400 text-center mt-6">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-indigo-600 hover:text-indigo-500 transition-colors"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};
