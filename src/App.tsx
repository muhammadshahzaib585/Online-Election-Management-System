import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { ToastContainer } from './components/shared/ToastContainer';
import { useAuthStore } from './stores/authStore';

// Public Pages
import { LandingPage } from './pages/public/LandingPage';
import { ElectionDetails } from './pages/public/ElectionDetails';

// Auth Pages
import { LoginPage } from './pages/auth/LoginPage';
import { SignupPage } from './pages/auth/SignupPage';
import { VerifyEmail } from './pages/auth/VerifyEmail';
import { ForgotPassword } from './pages/auth/ForgotPassword';
import { ResetPassword } from './pages/auth/ResetPassword';

// Admin Pages
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminRequests } from './pages/admin/AdminRequests';
import { AuditLogs } from './pages/admin/AuditLogs';

// Creator Pages
import { CreatorDashboard } from './pages/creator/CreatorDashboard';
import { CreateElection } from './pages/creator/CreateElection';
import { ManageCandidates } from './pages/creator/ManageCandidates';
import { ManageVoters } from './pages/creator/ManageVoters';

// Voter Pages
import { VoterDashboard } from './pages/voter/VoterDashboard';
import { VotePage } from './pages/voter/VotePage';

function App() {
  useEffect(() => {
    const unsubscribe = useAuthStore.getState().initialize();
    return () => unsubscribe();
  }, []);

  return (
    <Router>
      <ToastContainer />
      <Routes>
        {/* ── Public ── */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/elections/:id" element={<ElectionDetails />} />

        {/* ── Auth ── */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* ── Super Admin ── */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['super_admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/requests"
          element={
            <ProtectedRoute allowedRoles={['super_admin']}>
              <AdminRequests />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/audit-logs"
          element={
            <ProtectedRoute allowedRoles={['super_admin']}>
              <AuditLogs />
            </ProtectedRoute>
          }
        />

        {/* ── Creator ── */}
        <Route
          path="/creator/dashboard"
          element={
            <ProtectedRoute allowedRoles={['creator']}>
              <CreatorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/creator/elections/new"
          element={
            <ProtectedRoute allowedRoles={['creator']}>
              <CreateElection />
            </ProtectedRoute>
          }
        />
        <Route
          path="/creator/elections/:id/candidates"
          element={
            <ProtectedRoute allowedRoles={['creator']}>
              <ManageCandidates />
            </ProtectedRoute>
          }
        />
        <Route
          path="/creator/elections/:id/voters"
          element={
            <ProtectedRoute allowedRoles={['creator']}>
              <ManageVoters />
            </ProtectedRoute>
          }
        />

        {/* ── Voter ── */}
        <Route
          path="/voter/dashboard"
          element={
            <ProtectedRoute allowedRoles={['voter']}>
              <VoterDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/vote/:electionId"
          element={
            <ProtectedRoute allowedRoles={['voter']}>
              <VotePage />
            </ProtectedRoute>
          }
        />

        {/* ── Catch-All ── */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
