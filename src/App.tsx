import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { ToastProvider } from './components/ui/ToastRegion';
import { AuthProvider } from './features/auth/AuthContext';
import { RequireAuth } from './features/auth/AuthGuard';
import { AppShell } from './components/layout/AppShell';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { ResetPasswordPage } from './features/auth/ResetPasswordPage';
import { ProfileSettingsPage } from './features/auth/ProfileSettingsPage';
import { HomeDashboardPage } from './features/dashboards/HomeDashboardPage';
import { SubmitComplaintPage } from './features/complaints/SubmitComplaintPage';
import { ComplaintsListPage } from './features/complaints/ComplaintsListPage';
import { ComplaintDetailPage } from './features/complaints/ComplaintDetailPage';
import { LostFoundPage } from './features/lost-found/LostFoundPage';
import { NoticesPage } from './features/notices/NoticesPage';
import { TransportPage } from './features/transport/TransportPage';
import { CampusDirectoryPage } from './features/directory/CampusDirectoryPage';
import { NotificationsPage } from './features/notifications/NotificationsPage';
import { StaffTaskBoardPage } from './features/dashboards/StaffTaskBoardPage';
import { DepartmentConsolePage } from './features/dashboards/DepartmentConsolePage';
import { AnalyticsPage } from './features/analytics/AnalyticsPage';
import { SuperAdminPage } from './features/dashboards/SuperAdminPage';

const ROUTE_TITLES: Record<string, string> = {
  '/login': 'Sign In | CampusFix',
  '/register': 'Register | CampusFix',
  '/reset-password': 'Reset Password | CampusFix',
  '/dashboard': 'Dashboard | CampusFix',
  '/complaints': 'Campus Issues | CampusFix',
  '/complaints/new': 'Report an Issue | CampusFix',
  '/lost-found': 'Lost & Found | CampusFix',
  '/notices': 'Notices & Announcements | CampusFix',
  '/transport': 'Transport & Buses | CampusFix',
  '/directory': 'Campus Directory | CampusFix',
  '/notifications': 'Notifications | CampusFix',
  '/staff/tasks': 'Staff Task Board | CampusFix',
  '/department': 'Department Console | CampusFix',
  '/analytics': 'Analytics & Reports | CampusFix',
  '/admin': 'Super Admin Console | CampusFix',
  '/settings': 'Profile & Settings | CampusFix',
};

function RouteTitleSync() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = ROUTE_TITLES[pathname] ?? 'CampusFix | VSM College, Ravulapalem';
  }, [pathname]);
  return null;
}

function ProtectedShell({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: Parameters<typeof RequireAuth>[0]['allowedRoles'];
}) {
  return (
    <RequireAuth allowedRoles={allowedRoles}>
      <AppShell>{children}</AppShell>
    </RequireAuth>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <RouteTitleSync />
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              <Route
                path="/dashboard"
                element={
                  <ProtectedShell>
                    <HomeDashboardPage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/complaints/new"
                element={
                  <ProtectedShell>
                    <SubmitComplaintPage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/complaints"
                element={
                  <ProtectedShell>
                    <ComplaintsListPage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/complaints/:id"
                element={
                  <ProtectedShell>
                    <ComplaintDetailPage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/lost-found"
                element={
                  <ProtectedShell>
                    <LostFoundPage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/notices"
                element={
                  <ProtectedShell>
                    <NoticesPage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/transport"
                element={
                  <ProtectedShell>
                    <TransportPage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/directory"
                element={
                  <ProtectedShell>
                    <CampusDirectoryPage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/notifications"
                element={
                  <ProtectedShell>
                    <NotificationsPage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/staff/tasks"
                element={
                  <ProtectedShell allowedRoles={['campus_staff', 'super_admin']}>
                    <StaffTaskBoardPage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/department"
                element={
                  <ProtectedShell allowedRoles={['department_admin', 'super_admin']}>
                    <DepartmentConsolePage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/analytics"
                element={
                  <ProtectedShell allowedRoles={['department_admin', 'super_admin']}>
                    <AnalyticsPage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedShell allowedRoles={['super_admin']}>
                    <SuperAdminPage />
                  </ProtectedShell>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedShell>
                    <ProfileSettingsPage />
                  </ProtectedShell>
                }
              />

              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;
