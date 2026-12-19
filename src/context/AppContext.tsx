import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEMO_USERS, SEED_LOST_FOUND, SEED_NOTIFICATIONS, SEED_TICKETS } from '../data/seed';
import type {
  AppRoute,
  ClaimStatus,
  CreateLostFoundInput,
  CreateTicketInput,
  LostFoundItem,
  NotificationItem,
  ThemeMode,
  Ticket,
  TicketPriority,
  TicketStatus,
  ToastMessage,
  UserProfile,
  UserRole,
} from '../types';
import { generateId, slaHoursForPriority } from '../utils/format';
import { readStorage, removeStorage, STORAGE_KEYS, writeStorage } from '../utils/storage';

interface PersistedState {
  role: UserRole;
  activeRoute: AppRoute;
  tickets: Ticket[];
  lostFoundItems: LostFoundItem[];
  notifications: NotificationItem[];
  isAuthenticated: boolean;
}

const DEFAULT_PERSISTED: PersistedState = {
  role: 'student',
  activeRoute: 'landing',
  tickets: SEED_TICKETS,
  lostFoundItems: SEED_LOST_FOUND,
  notifications: SEED_NOTIFICATIONS,
  isAuthenticated: false,
};

interface AppContextValue {
  user: UserProfile;
  role: UserRole;
  isAuthenticated: boolean;
  theme: ThemeMode;
  activeRoute: AppRoute;
  tickets: Ticket[];
  lostFoundItems: LostFoundItem[];
  notifications: NotificationItem[];
  unreadCount: number;
  toasts: ToastMessage[];
  isCommandOpen: boolean;
  isNotificationsOpen: boolean;
  focusedEntityId: string | null;
  setIsCommandOpen: (open: boolean) => void;
  setIsNotificationsOpen: (open: boolean) => void;
  clearFocusedEntity: () => void;
  navigate: (route: AppRoute, entityId?: string) => void;
  loginAs: (role: UserRole, targetRoute?: AppRoute) => void;
  switchRole: (role: UserRole) => void;
  logout: () => void;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  createTicket: (input: CreateTicketInput) => Ticket;
  updateTicket: (
    ticketId: string,
    updates: Partial<Pick<Ticket, 'status' | 'priority' | 'assignedToId'>>,
    summary?: string,
  ) => void;
  bulkUpdateTicketStatus: (ticketIds: string[], status: TicketStatus) => void;
  addTicketComment: (ticketId: string, message: string, isInternal?: boolean) => void;
  createLostFoundItem: (input: CreateLostFoundInput) => LostFoundItem;
  submitClaim: (itemId: string, answer: string, note: string) => void;
  reviewClaim: (itemId: string, claimId: string, decision: Exclude<ClaimStatus, 'Pending'>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  addToast: (title: string, description?: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function defaultRouteForRole(role: UserRole): AppRoute {
  if (role === 'faculty') return 'faculty-dashboard';
  if (role === 'guest') return 'lost-found';
  return 'student-dashboard';
}

function getInitialTheme(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEYS.THEME);
    return stored === 'light' || stored === 'dark' ? stored : 'dark';
  } catch {
    return 'dark';
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() =>
    readStorage<PersistedState>(STORAGE_KEYS.STATE, DEFAULT_PERSISTED),
  );
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [focusedEntityId, setFocusedEntityId] = useState<string | null>(null);

  // Sync persisted state to localStorage
  useEffect(() => {
    writeStorage(STORAGE_KEYS.STATE, state);
  }, [state]);

  // Sync theme to document root & meta color-scheme
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? 'dark' : 'light');
    }
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', theme === 'dark' ? '#070918' : '#eef2ff');
    }
    try {
      window.localStorage.setItem(STORAGE_KEYS.THEME, theme);
    } catch {
      // Ignore storage write error
    }
  }, [theme]);

  // Listen to cross-tab theme updates
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEYS.THEME && (event.newValue === 'dark' || event.newValue === 'light')) {
        setThemeState(event.newValue);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback(
    (title: string, description?: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `tst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4200);
    },
    [],
  );

  const user = DEMO_USERS[state.role];

  const navigate = useCallback((route: AppRoute, entityId?: string) => {
    setState((prev) => ({ ...prev, activeRoute: route }));
    setFocusedEntityId(entityId ?? null);
    setIsNotificationsOpen(false);
    setIsCommandOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const clearFocusedEntity = useCallback(() => {
    setFocusedEntityId(null);
  }, []);

  const loginAs = useCallback(
    (role: UserRole, targetRoute?: AppRoute) => {
      const nextRoute = targetRoute ?? defaultRouteForRole(role);
      setState((prev) => ({
        ...prev,
        role,
        isAuthenticated: true,
        activeRoute: nextRoute,
      }));
      addToast(
        `Signed in as ${DEMO_USERS[role].name}`,
        role === 'guest'
          ? 'Public Lost & Found gallery unlocked.'
          : `${DEMO_USERS[role].department} workspace ready.`,
        'success',
      );
    },
    [addToast],
  );

  const switchRole = useCallback(
    (role: UserRole) => {
      const nextRoute = defaultRouteForRole(role);
      setState((prev) => ({
        ...prev,
        role,
        isAuthenticated: true,
        activeRoute: nextRoute,
      }));
      addToast(
        `Switched to ${role === 'faculty' ? 'Faculty / Admin' : role === 'student' ? 'Student' : 'Guest'} View`,
        `Active profile: ${DEMO_USERS[role].name}`,
        'info',
      );
    },
    [addToast],
  );

  const logout = useCallback(() => {
    setState((prev) => ({
      ...prev,
      isAuthenticated: false,
      activeRoute: 'landing',
    }));
    addToast('Returned to Portal Gate', 'Select any role to jump back in.', 'info');
  }, [addToast]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const createTicket = useCallback(
    (input: CreateTicketInput): Ticket => {
      const createdAt = new Date().toISOString();
      const slaHours = slaHoursForPriority(input.priority);
      const slaDueAt = new Date(Date.now() + slaHours * 36e5).toISOString();
      const id = generateId('KT');
      const reporter = DEMO_USERS[state.role];

      const newTicket: Ticket = {
        id,
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category,
        building: input.building,
        room: input.room,
        priority: input.priority,
        status: 'Open',
        reporterId: reporter.id,
        reporterName: input.anonymous ? 'Anonymous Student' : reporter.name,
        reporterEmail: input.anonymous ? 'hidden@kietgroup.com' : reporter.email,
        anonymous: input.anonymous,
        assignedToId: null,
        photoDataUrl: input.photoDataUrl,
        createdAt,
        updatedAt: createdAt,
        slaDueAt,
        resolvedAt: null,
        comments: [],
        internalNotes: [],
        timeline: [
          {
            id: `ev-${Date.now()}`,
            label: 'Ticket Submitted',
            detail: input.anonymous
              ? 'Submitted anonymously via KIET CampusFix.'
              : `Submitted under ${input.category} (${input.priority} priority).`,
            timestamp: createdAt,
            actor: input.anonymous ? 'Anonymous' : reporter.name,
          },
        ],
      };

      const notification: NotificationItem = {
        id: generateId('NTF'),
        title: `New Ticket · ${id}`,
        message: `${newTicket.title} (${newTicket.building})`,
        createdAt,
        read: false,
        kind: input.priority === 'Critical' ? 'sla' : 'ticket',
        targetRoute: state.role === 'faculty' ? 'ticket-triage' : 'my-tickets',
        targetId: id,
      };

      setState((prev) => ({
        ...prev,
        tickets: [newTicket, ...prev.tickets],
        notifications: [notification, ...prev.notifications],
      }));

      addToast(`Ticket ${id} submitted`, `SLA target: ${slaHours} hours (${input.priority}).`, 'success');
      return newTicket;
    },
    [addToast, state.role],
  );

  const updateTicket = useCallback(
    (
      ticketId: string,
      updates: Partial<Pick<Ticket, 'status' | 'priority' | 'assignedToId'>>,
      summary?: string,
    ) => {
      const nowIso = new Date().toISOString();
      const actor = DEMO_USERS[state.role].name;

      setState((prev) => ({
        ...prev,
        tickets: prev.tickets.map((ticket) => {
          if (ticket.id !== ticketId) return ticket;
          const nextPriority: TicketPriority = updates.priority ?? ticket.priority;
          const nextStatus: TicketStatus = updates.status ?? ticket.status;
          const isResolving =
            (nextStatus === 'Resolved' || nextStatus === 'Closed') &&
            ticket.status !== 'Resolved' &&
            ticket.status !== 'Closed';

          const eventDetail =
            summary ??
            Object.entries(updates)
              .map(([k, v]) => `${k}: ${String(v ?? 'Unassigned')}`)
              .join(' · ');

          return {
            ...ticket,
            ...updates,
            priority: nextPriority,
            status: nextStatus,
            slaDueAt:
              updates.priority && updates.priority !== ticket.priority
                ? new Date(
                    new Date(ticket.createdAt).getTime() + slaHoursForPriority(nextPriority) * 36e5,
                  ).toISOString()
                : ticket.slaDueAt,
            resolvedAt: isResolving ? nowIso : ticket.resolvedAt,
            updatedAt: nowIso,
            timeline: [
              ...ticket.timeline,
              {
                id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                label: updates.status ? `Status → ${updates.status}` : 'Ticket Updated',
                detail: eventDetail,
                timestamp: nowIso,
                actor,
              },
            ],
          };
        }),
      }));

      addToast(`Updated ${ticketId}`, summary ?? 'Ticket metadata saved.', 'success');
    },
    [addToast, state.role],
  );

  const bulkUpdateTicketStatus = useCallback(
    (ticketIds: string[], status: TicketStatus) => {
      const idSet = new Set(ticketIds);
      const nowIso = new Date().toISOString();
      const actor = DEMO_USERS[state.role].name;

      setState((prev) => ({
        ...prev,
        tickets: prev.tickets.map((ticket) => {
          if (!idSet.has(ticket.id)) return ticket;
          const isResolving = status === 'Resolved' || status === 'Closed';
          return {
            ...ticket,
            status,
            resolvedAt: isResolving && !ticket.resolvedAt ? nowIso : ticket.resolvedAt,
            updatedAt: nowIso,
            timeline: [
              ...ticket.timeline,
              {
                id: `ev-${Date.now()}-${ticket.id}`,
                label: `Bulk Status → ${status}`,
                detail: 'Updated via Faculty Triage bulk action.',
                timestamp: nowIso,
                actor,
              },
            ],
          };
        }),
      }));

      addToast(`Updated ${ticketIds.length} tickets`, `All selected moved to ${status}.`, 'success');
    },
    [addToast, state.role],
  );

  const addTicketComment = useCallback(
    (ticketId: string, message: string, isInternal = false) => {
      const trimmed = message.trim();
      if (!trimmed) return;
      const nowIso = new Date().toISOString();
      const author = DEMO_USERS[state.role];

      const comment = {
        id: `cmt-${Date.now()}`,
        authorName: author.name,
        authorRole: author.role,
        message: trimmed,
        createdAt: nowIso,
        isInternal,
      };

      setState((prev) => ({
        ...prev,
        tickets: prev.tickets.map((ticket) => {
          if (ticket.id !== ticketId) return ticket;
          return {
            ...ticket,
            updatedAt: nowIso,
            comments: isInternal ? ticket.comments : [...ticket.comments, comment],
            internalNotes: isInternal ? [...ticket.internalNotes, comment] : ticket.internalNotes,
          };
        }),
      }));

      addToast(
        isInternal ? 'Internal note added' : 'Reply posted',
        isInternal ? 'Visible only to Faculty & Admin staff.' : `Added to ${ticketId} thread.`,
        'info',
      );
    },
    [addToast, state.role],
  );

  const createLostFoundItem = useCallback(
    (input: CreateLostFoundInput): LostFoundItem => {
      const nowIso = new Date().toISOString();
      const author = DEMO_USERS[state.role];
      const id = generateId('LF');

      const newItem: LostFoundItem = {
        id,
        ...input,
        title: input.title.trim(),
        description: input.description.trim(),
        postedById: author.id,
        postedByName: author.name,
        postedByRole: author.role,
        resolved: false,
        createdAt: nowIso,
        claims: [],
      };

      setState((prev) => ({
        ...prev,
        lostFoundItems: [newItem, ...prev.lostFoundItems],
        notifications: [
          {
            id: generateId('NTF'),
            title: `${input.kind === 'lost' ? 'Lost' : 'Found'} Item Posted · ${id}`,
            message: `${newItem.title} at ${newItem.building}`,
            createdAt: nowIso,
            read: false,
            kind: 'lost-found',
            targetRoute: 'lost-found',
            targetId: id,
          },
          ...prev.notifications,
        ],
      }));

      addToast(
        `Posted to Lost & Found`,
        `${newItem.title} is now searchable by the campus.`,
        'success',
      );
      return newItem;
    },
    [addToast, state.role],
  );

  const submitClaim = useCallback(
    (itemId: string, answer: string, note: string) => {
      const claimant = DEMO_USERS[state.role];
      const nowIso = new Date().toISOString();
      const claimId = generateId('CLM');

      setState((prev) => ({
        ...prev,
        lostFoundItems: prev.lostFoundItems.map((item) => {
          if (item.id !== itemId) return item;
          return {
            ...item,
            claims: [
              {
                id: claimId,
                itemId,
                claimantName: claimant.name,
                claimantEmail: claimant.email,
                claimantRole: claimant.role,
                answer: answer.trim(),
                note: note.trim(),
                status: 'Pending',
                createdAt: nowIso,
              },
              ...item.claims,
            ],
          };
        }),
        notifications: [
          {
            id: generateId('NTF'),
            title: `Verification Claim Submitted`,
            message: `${claimant.name} submitted a claim for ${itemId}.`,
            createdAt: nowIso,
            read: false,
            kind: 'lost-found',
            targetRoute: 'lost-found',
            targetId: itemId,
          },
          ...prev.notifications,
        ],
      }));

      addToast('Claim submitted for review', 'Owner or Faculty Admin will verify your answer.', 'success');
    },
    [addToast, state.role],
  );

  const reviewClaim = useCallback(
    (itemId: string, claimId: string, decision: Exclude<ClaimStatus, 'Pending'>) => {
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        lostFoundItems: prev.lostFoundItems.map((item) => {
          if (item.id !== itemId) return item;
          return {
            ...item,
            resolved: decision === 'Approved' ? true : item.resolved,
            claims: item.claims.map((claim) => {
              if (claim.id === claimId) {
                return { ...claim, status: decision, reviewedAt: nowIso };
              }
              if (decision === 'Approved' && claim.status === 'Pending') {
                return { ...claim, status: 'Rejected', reviewedAt: nowIso };
              }
              return claim;
            }),
          };
        }),
      }));

      addToast(
        decision === 'Approved' ? 'Claim approved & item marked returned' : 'Claim declined',
        `Updated verification status on ${itemId}.`,
        decision === 'Approved' ? 'success' : 'warning',
      );
    },
    [addToast],
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((item) =>
        item.id === id ? { ...item, read: true } : item,
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((item) => ({ ...item, read: true })),
    }));
    addToast('All caught up', 'All notifications marked as read.', 'info');
  }, [addToast]);

  const clearNotifications = useCallback(() => {
    setState((prev) => ({ ...prev, notifications: [] }));
  }, []);

  const resetDemoData = useCallback(() => {
    removeStorage(STORAGE_KEYS.STATE);
    setState({
      ...DEFAULT_PERSISTED,
      isAuthenticated: state.isAuthenticated,
      role: state.role,
      activeRoute: state.activeRoute,
    });
    addToast('Demo data restored', 'Seeded tickets, claims, and alerts have been reset.', 'info');
  }, [addToast, state.activeRoute, state.isAuthenticated, state.role]);

  const unreadCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      role: state.role,
      isAuthenticated: state.isAuthenticated,
      theme,
      activeRoute: state.activeRoute,
      tickets: state.tickets,
      lostFoundItems: state.lostFoundItems,
      notifications: state.notifications,
      unreadCount,
      toasts,
      isCommandOpen,
      isNotificationsOpen,
      focusedEntityId,
      setIsCommandOpen,
      setIsNotificationsOpen,
      clearFocusedEntity,
      navigate,
      loginAs,
      switchRole,
      logout,
      toggleTheme,
      setTheme,
      createTicket,
      updateTicket,
      bulkUpdateTicketStatus,
      addTicketComment,
      createLostFoundItem,
      submitClaim,
      reviewClaim,
      markNotificationRead,
      markAllNotificationsRead,
      clearNotifications,
      addToast,
      dismissToast,
      resetDemoData,
    }),
    [
      addTicketComment,
      addToast,
      bulkUpdateTicketStatus,
      clearFocusedEntity,
      clearNotifications,
      createLostFoundItem,
      createTicket,
      dismissToast,
      focusedEntityId,
      isCommandOpen,
      isNotificationsOpen,
      loginAs,
      logout,
      markAllNotificationsRead,
      markNotificationRead,
      navigate,
      resetDemoData,
      reviewClaim,
      state,
      submitClaim,
      switchRole,
      theme,
      toasts,
      toggleTheme,
      setTheme,
      unreadCount,
      updateTicket,
      user,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
