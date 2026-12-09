import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoadingSpinner from './components/common/LoadingSpinner';

import HomePage from './pages/HomePage';
import AuthPage from './pages/AuthPage';
import AdminLayout from './layouts/AdminLayout';
import MemberLayout from './layouts/MemberLayout';

import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import MembersPage from './pages/admin/MembersPage';
import AttendancePage from './pages/admin/AttendancePage';
import MembershipsPage from './pages/admin/MembershipsPage';
import PaymentsPage from './pages/admin/PaymentsPage';
import TrainersPage from './pages/admin/TrainersPage';
import WorkoutsPage from './pages/admin/WorkoutsPage';
import NotificationsPage from './pages/admin/NotificationsPage';
import ReportsPage from './pages/admin/ReportsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

import MemberOverviewPage from './pages/member/MemberOverviewPage';
import MemberAttendancePage from './pages/member/MemberAttendancePage';
import MemberBillingPage from './pages/member/MemberBillingPage';
import MemberWorkoutsPage from './pages/member/MemberWorkoutsPage';
import MemberNotificationsPage from './pages/member/MemberNotificationsPage';
import MemberProfilePage from './pages/member/MemberProfilePage';

function ProtectedRoute({ allowedRole, children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-zinc-50 dark:bg-zinc-950">
        <LoadingSpinner label="Verifying FITZONE session..." />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRole && user.role !== allowedRole) {
    return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/member'} replace />;
  }
  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<AuthPage mode="login" />} />
              <Route path="/register" element={<AuthPage mode="register" />} />

              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRole="ADMIN">
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminDashboardPage />} />
                <Route path="members" element={<MembersPage />} />
                <Route path="attendance" element={<AttendancePage />} />
                <Route path="memberships" element={<MembershipsPage />} />
                <Route path="payments" element={<PaymentsPage />} />
                <Route path="trainers" element={<TrainersPage />} />
                <Route path="workouts" element={<WorkoutsPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
              </Route>

              <Route
                path="/member"
                element={
                  <ProtectedRoute allowedRole="MEMBER">
                    <MemberLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<MemberOverviewPage />} />
                <Route path="attendance" element={<MemberAttendancePage />} />
                <Route path="billing" element={<MemberBillingPage />} />
                <Route path="workouts" element={<MemberWorkoutsPage />} />
                <Route path="notifications" element={<MemberNotificationsPage />} />
                <Route path="profile" element={<MemberProfilePage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
