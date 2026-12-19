import {
  ArrowRight,
  BarChart3,
  FilePlus2,
  Home,
  LayoutDashboard,
  Moon,
  PackageSearch,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Ticket as TicketIcon,
  UserCircle2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ModalDialog } from './ModalDialog';

interface PaletteAction {
  id: string;
  group: string;
  label: string;
  subtitle: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

export function CommandPalette() {
  const {
    isCommandOpen,
    setIsCommandOpen,
    navigate,
    switchRole,
    toggleTheme,
    theme,
    tickets,
    lostFoundItems,
    role,
    backendMode,
    resetDemoData,
  } = useApp();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const actions = useMemo<PaletteAction[]>(() => {
    const base: PaletteAction[] = [
      {
        id: 'nav-landing',
        group: 'Navigation',
        label: 'Portal Home / Role Gate',
        subtitle: 'Switch persona or view campus hero',
        icon: <Home className="h-4 w-4 text-cyan-400" />,
        onSelect: () => navigate('landing'),
      },
      {
        id: 'nav-student',
        group: 'Navigation',
        label: 'Student Overview',
        subtitle: 'Live stats, timeline & quick-report',
        icon: <LayoutDashboard className="h-4 w-4 text-cyan-400" />,
        onSelect: () => navigate('student-dashboard'),
      },
      {
        id: 'nav-submit',
        group: 'Navigation',
        label: 'Report New Campus Issue',
        subtitle: 'Submit a maintenance or IT ticket',
        icon: <FilePlus2 className="h-4 w-4 text-violet-400" />,
        onSelect: () => navigate('submit-ticket'),
      },
      {
        id: 'nav-my-tickets',
        group: 'Navigation',
        label: 'My Tickets',
        subtitle: 'Track status, stepper & replies',
        icon: <TicketIcon className="h-4 w-4 text-cyan-400" />,
        onSelect: () => navigate('my-tickets'),
      },
      {
        id: 'nav-faculty',
        group: 'Navigation',
        label: 'Faculty Analytics Dashboard',
        subtitle: 'KPIs, SLA alerts & Recharts trends',
        icon: <BarChart3 className="h-4 w-4 text-fuchsia-400" />,
        onSelect: () => navigate('faculty-dashboard'),
      },
      {
        id: 'nav-triage',
        group: 'Navigation',
        label: 'Ticket Triage Table & Board',
        subtitle: 'Assign staff, override priority, bulk CSV',
        icon: <ShieldCheck className="h-4 w-4 text-fuchsia-400" />,
        onSelect: () => navigate('ticket-triage'),
      },
      {
        id: 'nav-lost',
        group: 'Navigation',
        label: 'Lost & Found Gallery',
        subtitle: 'Public board, matches & claims',
        icon: <PackageSearch className="h-4 w-4 text-emerald-400" />,
        onSelect: () => navigate('lost-found'),
      },
      {
        id: 'nav-settings',
        group: 'Navigation',
        label: 'Preferences & Settings',
        subtitle: 'Theme, demo data & accessibility',
        icon: <Settings className="h-4 w-4 text-slate-300" />,
        onSelect: () => navigate('settings'),
      },
      {
        id: 'act-theme',
        group: 'Quick Actions',
        label: `Switch to ${theme === 'dark' ? 'Light Glass' : 'Dark Glass'} Mode`,
        subtitle: 'Toggle glossy surface theme',
        icon:
          theme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 text-violet-500" />
          ),
        onSelect: () => {
          toggleTheme();
          setIsCommandOpen(false);
        },
      },
      {
        id: 'role-student',
        group: 'Switch Role',
        label: 'Enter Student View (Aarav Menon)',
        subtitle: 'Issue reporting & personal tracker',
        icon: <UserCircle2 className="h-4 w-4 text-cyan-400" />,
        onSelect: () => switchRole('student'),
      },
      {
        id: 'role-faculty',
        group: 'Switch Role',
        label: 'Enter Faculty / Admin View (Dr. Priya Nair)',
        subtitle: 'Analytics, SLA triage & CSV exports',
        icon: <ShieldCheck className="h-4 w-4 text-violet-400" />,
        onSelect: () => switchRole('faculty'),
      },
      {
        id: 'role-guest',
        group: 'Switch Role',
        label: 'Enter Guest View (Lost & Found)',
        subtitle: 'Public gallery access only',
        icon: <PackageSearch className="h-4 w-4 text-fuchsia-400" />,
        onSelect: () => switchRole('guest'),
      },
      {
        id: 'act-reset',
        group: 'Quick Actions',
        label: 'Reset Demo Data',
        subtitle: 'Restore seeded tickets and Lost & Found',
        icon: <RotateCcw className="h-4 w-4 text-amber-400" />,
        onSelect: () => {
          resetDemoData();
          setIsCommandOpen(false);
        },
      },
    ];

    const visibleBase = base.filter((action) => {
      if (backendMode && (action.id.startsWith('role-') || action.id === 'act-reset')) {
        return false;
      }
      if (role === 'guest' && ['nav-student', 'nav-submit', 'nav-my-tickets', 'nav-faculty', 'nav-triage'].includes(action.id)) {
        return false;
      }
      if (role === 'student' && ['nav-faculty', 'nav-triage'].includes(action.id)) {
        return false;
      }
      if (role === 'faculty' && ['nav-student', 'nav-my-tickets'].includes(action.id)) {
        return false;
      }
      return true;
    });

    const ticketActions: PaletteAction[] = tickets.slice(0, 8).map((t) => ({
      id: `tkt-${t.id}`,
      group: 'Tickets',
      label: `${t.id} · ${t.title}`,
      subtitle: `${t.building} · ${t.status} · ${t.priority}`,
      icon: <TicketIcon className="h-4 w-4 text-cyan-300" />,
      onSelect: () => navigate(role === 'faculty' ? 'ticket-triage' : 'my-tickets', t.id),
    }));

    const lfActions: PaletteAction[] = lostFoundItems.slice(0, 6).map((item) => ({
      id: `lf-${item.id}`,
      group: 'Lost & Found',
      label: `${item.id} · ${item.title}`,
      subtitle: `${item.kind.toUpperCase()} · ${item.building}`,
      icon: <PackageSearch className="h-4 w-4 text-fuchsia-300" />,
      onSelect: () => navigate('lost-found', item.id),
    }));

    return [...visibleBase, ...ticketActions, ...lfActions];
  }, [
    lostFoundItems,
    backendMode,
    navigate,
    resetDemoData,
    role,
    setIsCommandOpen,
    switchRole,
    theme,
    tickets,
    toggleTheme,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions.slice(0, 14);
    return actions
      .filter(
        (a) =>
          a.label.toLowerCase().includes(q) ||
          a.subtitle.toLowerCase().includes(q) ||
          a.group.toLowerCase().includes(q),
      )
      .slice(0, 18);
  }, [actions, query]);

  const safeActiveIdx = Math.min(activeIndex, Math.max(0, filtered.length - 1));

  const runSelection = (index: number) => {
    const target = filtered[index];
    if (!target) return;
    setQuery('');
    setActiveIndex(0);
    target.onSelect();
  };

  return (
    <ModalDialog
      open={isCommandOpen}
      onClose={() => {
        setIsCommandOpen(false);
        setQuery('');
      }}
      title="Command Palette"
      hideHeader
      ariaLabel="Command Palette"
    >
      <div className="space-y-3">
        <div className="flex items-center gap-3 border-b border-[var(--glass-border)] pb-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--accent-cyan)]" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((i) => Math.min(filtered.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                runSelection(safeActiveIdx);
              }
            }}
            placeholder="Jump to a page, ticket ID, Lost & Found item, or action..."
            aria-label="Search commands"
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <kbd className="hidden rounded-lg border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)] sm:inline">
            ESC
          </kbd>
        </div>

        <ul role="listbox" aria-label="Command results" className="max-h-96 space-y-1 overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <li className="py-8 text-center text-sm text-[var(--text-muted)]">
              No matches for “{query}”. Try searching “triage”, “KT-1042”, or “theme”.
            </li>
          ) : (
            filtered.map((item, idx) => {
              const selected = idx === safeActiveIdx;
              return (
                <li key={item.id} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => runSelection(idx)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                      selected
                        ? 'border border-cyan-400/35 bg-cyan-500/12 text-[var(--text-primary)]'
                        : 'border border-transparent text-[var(--text-secondary)] hover:bg-[var(--glass-bg-subtle)]'
                    }`}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)]">
                      {item.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.label}</p>
                      <p className="truncate text-xs text-[var(--text-muted)]">
                        {item.group} · {item.subtitle}
                      </p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </ModalDialog>
  );
}
