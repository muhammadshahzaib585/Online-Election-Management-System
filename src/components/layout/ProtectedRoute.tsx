import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: Array<'super_admin' | 'creator' | 'voter'>;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { user, profile, loading, initialized } = useAuthStore();
  const location = useLocation();

  if (loading || !initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brandBg-light dark:bg-brandBg-dark">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 dark:text-slate-400 font-medium">Securing session...</p>
        </div>
      </div>
    );
  }

  if (!user || !profile) {
    return <Navigate to="/login" state={{ from: location, message: 'Please log in to continue.' }} replace />;
  }

  // Check if role is allowed
  if (!allowedRoles.includes(profile.role)) {
    // If voter tries to access creator/admin
    // Redirect to their default dashboard
    const defaultPath = 
      profile.role === 'super_admin' ? '/admin/dashboard' :
      profile.role === 'creator' ? '/creator/dashboard' : '/voter/dashboard';
      
    return <Navigate to={defaultPath} replace />;
  }

  // If creator, but is not approved (shouldn't happen because initially they sign up as voter and wait for approval)
  if (profile.role === 'creator' && !profile.is_approved) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brandBg-light dark:bg-brandBg-dark px-4">
        <div className="bg-white dark:bg-brandSurface-dark rounded-2xl shadow-xl border border-slate-100 dark:border-brandBorder-dark max-w-md w-full p-8 text-center">
          <div className="w-16 h-16 bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center mx-auto mb-6 text-amber-500">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">Awaiting Admin Approval</h2>
          <p className="text-slate-500 dark:text-slate-400 mb-6">
            Your request to become an election creator is pending approval. You will receive an email once approved.
          </p>
          <Navigate to="/voter/dashboard" replace />
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
