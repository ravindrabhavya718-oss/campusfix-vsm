import { motion } from 'framer-motion';
import {
  BarChart3,
  Bell,
  ChevronRight,
  Command,
  FilePlus2,
  LogOut,
  Menu,
  Moon,
  PackageSearch,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Ticket,
  UserCircle2,
  X,
  LayoutDashboard,
} from 'lucide-react';
import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import type { AppRoute, UserRole } from '../../types';

interface NavItem {
  route: AppRoute;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    user,
    role,
    theme,
    activeRoute,
    unreadCount,
    tickets,
    lostFoundItems,
    backendMode,
    navigate,
    switchRole,
    logout,
    toggleTheme,
    setIsCommandOpen,
    setIsNotificationsOpen,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const openTicketCount = tickets.filter(
    (t) => t.status === 'Open' || t.status === 'In Progress',
  ).length;
  const activeLfCount = lostFoundItems.filter((i) => !i.resolved).length;

  const navItems: NavItem[] =
    role === 'faculty'
      ? [
          {
            route: 'faculty-dashboard',
            label: 'Analytics',
            icon: <BarChart3 className="h-4 w-4" />,
          },
          {
            route: 'ticket-triage',
            label: 'Ticket Triage',
            icon: <ShieldCheck className="h-4 w-4" />,
            badge: openTicketCount,
          },
          {
            route: 'lost-found',
            label: 'Lost & Found',
            icon: <PackageSearch className="h-4 w-4" />,
            badge: activeLfCount,
          },
          {
            route: 'submit-ticket',
            label: 'Report Issue',
            icon: <FilePlus2 className="h-4 w-4" />,
          },
          {
            route: 'settings',
            label: 'Settings',
            icon: <Settings className="h-4 w-4" />,
          },
        ]
      : role === 'guest'
        ? [
            {
              route: 'lost-found',
              label: 'Lost & Found',
              icon: <PackageSearch className="h-4 w-4" />,
              badge: activeLfCount,
            },
            {
              route: 'settings',
              label: 'Settings',
              icon: <Settings className="h-4 w-4" />,
            },
          ]
        : [
            {
              route: 'student-dashboard',
              label: 'Overview',
              icon: <LayoutDashboard className="h-4 w-4" />,
            },
            {
              route: 'submit-ticket',
              label: 'Report Issue',
              icon: <FilePlus2 className="h-4 w-4" />,
            },
            {
              route: 'my-tickets',
              label: 'My Tickets',
              icon: <Ticket className="h-4 w-4" />,
              badge: openTicketCount,
            },
            {
              route: 'lost-found',
              label: 'Lost & Found',
              icon: <PackageSearch className="h-4 w-4" />,
              badge: activeLfCount,
            },
            {
              route: 'settings',
              label: 'Settings',
              icon: <Settings className="h-4 w-4" />,
            },
          ];

  const roles: { id: UserRole; label: string }[] = [
    { id: 'student', label: 'Student' },
    { id: 'faculty', label: 'Faculty' },
    { id: 'guest', label: 'Guest' },
  ];

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <button
        type="button"
        onClick={() => {
          navigate('landing');
          setMobileMenuOpen(false);
        }}
        className="flex items-center gap-3 px-2 py-2 text-left"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 via-indigo-500 to-fuchsia-500 text-white shadow-glow-cyan">
          <Sparkles className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold tracking-tight text-[var(--text-primary)]">
            KIET <span className="text-gradient">CampusFix</span>
          </p>
          <p className="truncate text-[11px] font-medium text-[var(--text-muted)]">
            KIET College · Korangi
          </p>
        </div>
      </button>

      {/* Local role simulation is unavailable for authenticated Supabase accounts. */}
      {!backendMode && <div className="mt-5 rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] p-1.5">
        <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
          Workspace Role
        </p>
        <div className="grid grid-cols-3 gap-1">
          {roles.map((item) => {
            const active = role === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  switchRole(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`relative rounded-xl px-2 py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={isMobile ? 'role-pill-mobile' : 'role-pill-desktop'}
                    className="absolute inset-0 -z-10 rounded-xl border border-cyan-400/40 bg-gradient-to-r from-cyan-500/20 via-violet-500/20 to-fuchsia-500/20 shadow-glow-cyan"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
      }

      {/* Nav Links */}
      <nav aria-label="Main navigation" className="mt-5 flex-1 space-y-1.5">
        {navItems.map((item) => {
          const active = activeRoute === item.route;
          return (
            <button
              key={item.route}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                navigate(item.route);
                setMobileMenuOpen(false);
              }}
              className={`group relative flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition ${
                active
                  ? 'text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--glass-bg-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={isMobile ? 'nav-glow-mobile' : 'nav-glow-desktop'}
                  className="absolute inset-0 -z-10 rounded-2xl border border-cyan-400/35 bg-gradient-to-r from-cyan-500/18 via-indigo-500/16 to-fuchsia-500/12 shadow-glow-cyan"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <span
                className={
                  active
                    ? 'text-[var(--accent-cyan)]'
                    : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                }
              >
                {item.icon}
              </span>
              <span className="flex-1 text-left">{item.label}</span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom User Card */}
      <div className="mt-auto space-y-2 border-t border-[var(--glass-border)] pt-4">
        <div className="flex items-center gap-3 rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] p-2.5">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-white ${user.avatarGradient}`}
          >
            {user.initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[var(--text-primary)]">{user.name}</p>
            <p className="truncate text-[11px] text-[var(--text-muted)]">{user.identifier}</p>
          </div>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
        </div>
        <button
          type="button"
          onClick={() => {
            void logout();
            setMobileMenuOpen(false);
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--glass-border)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-300"
        >
          <LogOut className="h-3.5 w-3.5" />
          Exit to Portal Gate
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative flex min-h-dvh w-full">
      {/* Desktop Translucent Sidebar */}
      <aside className="glass-panel sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-y-0 border-l-0 p-4 lg:flex">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-slate-950/65 backdrop-blur-sm"
          />
          <aside className="glass-panel-strong relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-y-0 border-l-0 p-4">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--glass-border)] text-[var(--text-secondary)]"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Glossy Top Navbar */}
        <header className="glass-panel sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-x-0 border-t-0 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] text-[var(--text-primary)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsCommandOpen(true)}
              className="group flex items-center gap-2.5 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] px-3 py-1.5 text-xs text-[var(--text-muted)] transition hover:border-cyan-400/45 hover:text-[var(--text-primary)] sm:min-w-[260px]"
            >
              <Command className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
              <span className="flex-1 text-left">Search tickets, items, actions...</span>
              <kbd className="hidden rounded-md border border-[var(--glass-border)] px-1.5 py-0.5 font-mono text-[10px] sm:inline">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} glass mode`}
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Glass`}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] text-[var(--text-secondary)] transition hover:border-[var(--glass-border-strong)] hover:text-[var(--text-primary)]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-violet-600" />}
            </button>

            {/* Notifications Bell */}
            <button
              type="button"
              onClick={() => setIsNotificationsOpen(true)}
              aria-label={`Open notifications (${unreadCount} unread)`}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] text-[var(--text-secondary)] transition hover:border-cyan-400/45 hover:text-[var(--text-primary)]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-cyan-400" />
                </span>
              )}
            </button>

            {/* Role / Avatar chip */}
            <button
              type="button"
              onClick={() => navigate('settings')}
              className="hidden items-center gap-2 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] py-1 pl-1.5 pr-3 text-left transition hover:border-[var(--glass-border-strong)] sm:flex"
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br text-[11px] font-bold text-white ${user.avatarGradient}`}
              >
                {user.initials}
              </span>
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                {user.name.split(' ')[0]}
              </span>
              <UserCircle2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            </button>
          </div>
        </header>

        {/* Page Container */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
