import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AppShell } from './components/layout/AppShell';
import { CommandPalette } from './components/ui/CommandPalette';
import { NotificationDrawer } from './components/ui/NotificationDrawer';
import { ToastContainer } from './components/ui/ToastContainer';
import { AppProvider, useApp } from './context/AppContext';
import { FacultyDashboardPage } from './pages/FacultyDashboardPage';
import { LandingPage } from './pages/LandingPage';
import { LostFoundPage } from './pages/LostFoundPage';
import { MyTicketsPage } from './pages/MyTicketsPage';
import { SettingsPage } from './pages/SettingsPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { SubmitTicketPage } from './pages/SubmitTicketPage';
import { TicketTriagePage } from './pages/TicketTriagePage';

function WorkspaceRouter() {
  const { activeRoute, backendLoading, isAuthenticated } = useApp();

  if (backendLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#070918] px-4 text-sm text-slate-300">
        Connecting to KIET CampusFix…
      </div>
    );
  }

  if (!isAuthenticated || activeRoute === 'landing') {
    return (
      <>
        <LandingPage />
        <CommandPalette />
        <ToastContainer />
      </>
    );
  }

  const renderPage = () => {
    switch (activeRoute) {
      case 'student-dashboard':
        return <StudentDashboardPage />;
      case 'submit-ticket':
        return <SubmitTicketPage />;
      case 'my-tickets':
        return <MyTicketsPage />;
      case 'faculty-dashboard':
        return <FacultyDashboardPage />;
      case 'ticket-triage':
        return <TicketTriagePage />;
      case 'lost-found':
        return <LostFoundPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <StudentDashboardPage />;
    }
  };

  return (
    <AppShell>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeRoute}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {renderPage()}
        </motion.div>
      </AnimatePresence>

      <CommandPalette />
      <NotificationDrawer />
      <ToastContainer />
    </AppShell>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <WorkspaceRouter />
      </AppProvider>
    </MotionConfig>
  );
}

export default App;
