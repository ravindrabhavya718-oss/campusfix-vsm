import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  Bus,
  ClipboardList,
  FileWarning,
  Home,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  PackageSearch,
  Settings,
  Shield,
  Users,
  BarChart3,
  X,
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { ROLE_LABELS } from '../../lib/rbac';
import { env } from '../../lib/env';
import { getSupabaseClient } from '../../lib/supabase';
import { ThemeToggle } from '../ui/ThemeToggle';
import { OfflineBanner } from '../ui/OfflineBanner';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Home;
  visible: boolean;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { profile, primaryRole, roles, can, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!env.isConfigured || !profile) return;
    const supabase = getSupabaseClient();
    const fetchUnread = async () => {
      const { count } = await supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', profile.id)
        .eq('is_read', false);
      setUnreadCount(count ?? 0);
    };
    void fetchUnread();
  }, [profile, location.pathname]);

  const navItems: NavItem[] = [
    { to: '/dashboard', label: 'Home Dashboard', icon: Home, visible: true },
    { to: '/complaints/new', label: 'Report an Issue', icon: FileWarning, visible: can('complaint:create') },
    { to: '/complaints', label: 'My & Campus Issues', icon: ClipboardList, visible: true },
    { to: '/lost-found', label: 'Lost & Found', icon: PackageSearch, visible: can('lost_found:participate') },
    { to: '/notices', label: 'Notices & Alerts', icon: Megaphone, visible: can('notice:read') },
    { to: '/transport', label: 'Transport & Buses', icon: Bus, visible: can('directory:read') },
    { to: '/directory', label: 'Campus Directory', icon: Building2, visible: can('directory:read') },
    {
      to: '/staff/tasks',
      label: 'Staff Task Board',
      icon: LayoutDashboard,
      visible: roles.includes('campus_staff'),
    },
    {
      to: '/department',
      label: 'Department Console',
      icon: Users,
      visible: roles.includes('department_admin') || roles.includes('super_admin'),
    },
    {
      to: '/analytics',
      label: 'Analytics & Reports',
      icon: BarChart3,
      visible: can('analytics:view'),
    },
    {
      to: '/admin',
      label: 'Super Admin',
      icon: Shield,
      visible: roles.includes('super_admin'),
    },
    { to: '/notifications', label: 'Notifications', icon: Bell, visible: true },
    { to: '/settings', label: 'Profile & Settings', icon: Settings, visible: true },
  ];

  const handleSignOut = async () => {
    await signOut();
    void navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-dvh flex flex-col">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <OfflineBanner />

      <header className="sticky top-0 z-30 border-b border-[var(--cf-border)] bg-[var(--cf-surface)]/95 backdrop-blur">
        <div className="max-w-[1400px] mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-controls="primary-sidebar"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="lg:hidden min-w-11 min-h-11 inline-flex items-center justify-center rounded-lg border border-[var(--cf-border)]"
            >
              {mobileMenuOpen ? <X aria-hidden="true" className="w-5 h-5" /> : <Menu aria-hidden="true" className="w-5 h-5" />}
            </button>
            <NavLink to="/dashboard" className="flex items-center gap-2.5 no-underline text-inherit">
              <img src="/favicon.svg" alt="" width={34} height={34} className="rounded-lg" />
              <div>
                <span className="font-extrabold text-base tracking-tight block leading-none">
                  CampusFix
                </span>
                <span className="text-[11px] text-[var(--cf-text-muted)] block mt-0.5">
                  {env.institutionName}
                </span>
              </div>
            </NavLink>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--cf-surface-muted)]">
              {ROLE_LABELS[primaryRole]}
            </span>

            <NavLink
              to="/notifications"
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative min-w-11 min-h-11 inline-flex items-center justify-center rounded-lg border border-[var(--cf-border)] bg-[var(--cf-surface-muted)]"
            >
              <Bell aria-hidden="true" className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-[var(--cf-danger)] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </NavLink>

            <ThemeToggle />

            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="cf-btn cf-btn-secondary px-3 text-xs"
            >
              <LogOut aria-hidden="true" className="w-4 h-4" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 max-w-[1400px] w-full mx-auto flex relative">
        <aside
          id="primary-sidebar"
          className={`${
            mobileMenuOpen ? 'block fixed inset-y-16 inset-inline-start-0 z-40 w-72 shadow-2xl' : 'hidden'
          } lg:block lg:static lg:w-64 shrink-0 border-r border-[var(--cf-border)] bg-[var(--cf-surface)] p-3 overflow-y-auto`}
        >
          <div className="px-3 py-2 mb-2 rounded-xl bg-[var(--cf-surface-muted)]">
            <p className="text-sm font-bold truncate">{profile?.full_name ?? 'Campus User'}</p>
            <p className="text-xs text-[var(--cf-text-muted)] truncate">
              {profile?.institutional_id || profile?.email}
            </p>
          </div>

          <nav aria-label="Primary">
            <ul className="space-y-1 list-none p-0 m-0">
              {navItems
                .filter((item) => item.visible)
                .map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        className={({ isActive }) =>
                          `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium no-underline transition-colors ${
                            isActive
                              ? 'bg-[var(--cf-brand)] text-[var(--cf-brand-contrast)] font-semibold'
                              : 'text-[var(--cf-text)] hover:bg-[var(--cf-surface-muted)]'
                          }`
                        }
                      >
                        <Icon aria-hidden="true" className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </NavLink>
                    </li>
                  );
                })}
            </ul>
          </nav>
        </aside>

        <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>

      <footer className="border-t border-[var(--cf-border)] bg-[var(--cf-surface)] py-4 px-4 text-xs text-[var(--cf-text-muted)]">
        <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>
            CampusFix — Configured for {env.institutionName} ({env.institutionLocation})
          </span>
          <span>
            Role-based access enforced via PostgreSQL RLS • Official institutional deployment requires verified admin configuration
          </span>
        </div>
      </footer>
    </div>
  );
}
