import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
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
import {
  addTicketCommentInBackend,
  bulkUpdateTicketStatusInBackend,
  clearNotificationsInBackend,
  createLostFoundItemInBackend,
  createTicketInBackend,
  fetchProfile,
  loadWorkspaceData,
  markAllNotificationsReadInBackend,
  markNotificationReadInBackend,
  reviewLostFoundClaimInBackend,
  submitLostFoundClaimInBackend,
  updateTicketInBackend,
} from '../lib/supabase-data';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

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
  backendMode: boolean;
  backendLoading: boolean;
  loginAs: (role: UserRole, targetRoute?: AppRoute) => void;
  signIn: (email: string, password: string, expectedRole: Exclude<UserRole, 'guest'>) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<boolean>;
  signInAsGuest: (name: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  switchRole: (role: UserRole) => void;
  logout: () => Promise<void>;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  createTicket: (input: CreateTicketInput) => Promise<Ticket | null>;
  updateTicket: (
    ticketId: string,
    updates: Partial<Pick<Ticket, 'status' | 'priority' | 'assignedToId'>>,
    summary?: string,
  ) => Promise<boolean>;
  bulkUpdateTicketStatus: (ticketIds: string[], status: TicketStatus) => Promise<boolean>;
  addTicketComment: (ticketId: string, message: string, isInternal?: boolean) => Promise<boolean>;
  createLostFoundItem: (input: CreateLostFoundInput) => Promise<LostFoundItem | null>;
  submitClaim: (itemId: string, answer: string, note: string) => Promise<boolean>;
  reviewClaim: (itemId: string, claimId: string, decision: Exclude<ClaimStatus, 'Pending'>) => Promise<boolean>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  clearNotifications: () => Promise<void>;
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

function canAccessRoute(role: UserRole, route: AppRoute): boolean {
  if (route === 'landing' || route === 'lost-found' || route === 'settings') return true;
  if (role === 'faculty') {
    return ['faculty-dashboard', 'ticket-triage', 'submit-ticket'].includes(route);
  }
  return role === 'student' && ['student-dashboard', 'submit-ticket', 'my-tickets'].includes(route);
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
    isSupabaseConfigured
      ? { ...DEFAULT_PERSISTED, tickets: [], lostFoundItems: [], notifications: [] }
      : readStorage<PersistedState>(STORAGE_KEYS.STATE, DEFAULT_PERSISTED),
  );
  const [authSession, setAuthSession] = useState<Session | null>(null);
  const [authInitialized, setAuthInitialized] = useState(!isSupabaseConfigured);
  const [backendUser, setBackendUser] = useState<UserProfile | null>(null);
  const [backendLoading, setBackendLoading] = useState(isSupabaseConfigured);
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [focusedEntityId, setFocusedEntityId] = useState<string | null>(null);
  const role = isSupabaseConfigured ? backendUser?.role ?? 'student' : state.role;
  const user = isSupabaseConfigured ? backendUser ?? DEMO_USERS.student : DEMO_USERS[state.role];
  const isAuthenticated = isSupabaseConfigured ? authSession !== null : state.isAuthenticated;
  const authUserId = authSession?.user.id;

  // Sync persisted state to localStorage
  useEffect(() => {
    if (!isSupabaseConfigured) {
      writeStorage(STORAGE_KEYS.STATE, state);
    }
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

  const refreshBackendData = useCallback(async (profile = backendUser) => {
    if (!supabase || !profile) {
      return;
    }
    const data = await loadWorkspaceData(profile);
    setState((prev) => ({
      ...prev,
      ...data,
      role: profile.role,
      isAuthenticated: true,
    }));
  }, [backendUser]);

  useEffect(() => {
    if (!supabase) {
      return;
    }
    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthSession(session);
      setAuthInitialized(true);
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) {
        return;
      }
      if (error) {
        addToast('Supabase session unavailable', error.message, 'error');
      }
      setAuthSession(data.session);
      setAuthInitialized(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [addToast]);

  useEffect(() => {
    if (!supabase || !authInitialized) {
      return;
    }
    let active = true;

    if (!authUserId) {
      setBackendUser(null);
      setState({
        ...DEFAULT_PERSISTED,
        tickets: [],
        lostFoundItems: [],
        notifications: [],
      });
      setBackendLoading(false);
      return () => {
        active = false;
      };
    }

    setBackendLoading(true);
    void (async () => {
      try {
        const profile = await fetchProfile(authUserId);
        const data = await loadWorkspaceData(profile);
        if (!active) {
          return;
        }
        setBackendUser(profile);
        setState({
          ...DEFAULT_PERSISTED,
          ...data,
          role: profile.role,
          isAuthenticated: true,
          activeRoute: defaultRouteForRole(profile.role),
        });
      } catch (error) {
        if (!active) {
          return;
        }
        addToast(
          'Could not load your CampusFix account',
          error instanceof Error ? error.message : 'Unexpected Supabase error.',
          'error',
        );
        await supabase.auth.signOut();
      } finally {
        if (active) {
          setBackendLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [addToast, authInitialized, authUserId]);

  const signIn = useCallback(
    async (email: string, password: string, expectedRole: Exclude<UserRole, 'guest'>) => {
      if (!supabase) {
        throw new Error('Supabase is not configured.');
      }
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        throw new Error(error.message);
      }
      const profile = await fetchProfile(data.user.id);
      if (profile.role !== expectedRole) {
        await supabase.auth.signOut();
        throw new Error(`This account is registered as ${profile.role}, not ${expectedRole}.`);
      }
    },
    [],
  );

  const signUp = useCallback(
    async (name: string, email: string, password: string) => {
      if (!supabase) {
        throw new Error('Supabase is not configured.');
      }
      if (name.trim().length < 2) {
        throw new Error('Enter your full name to create a student account.');
      }
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: name.trim() },
          emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
        },
      });
      if (error) {
        throw new Error(error.message);
      }
      if (!data.session) {
        addToast(
          'Check your email to verify your account',
          'Use the Confirm my email button. The link returns you to CampusFix.',
          'success',
        );
        return false;
      }
      return true;
    },
    [addToast],
  );

  const signInAsGuest = useCallback(async (name: string) => {
    if (!supabase) {
      throw new Error('Supabase is not configured.');
    }
    const { error } = await supabase.auth.signInAnonymously({
      options: { data: { full_name: name.trim() || 'Campus Visitor' } },
    });
    if (error) {
      throw new Error(error.message);
    }
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!supabase) {
      addToast('Demo access has no password reset', 'Use the role switcher in demo mode.', 'info');
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) {
      throw new Error(error.message);
    }
    addToast('Password reset email sent', 'Check your inbox for the reset link.', 'success');
  }, [addToast]);

  const refreshAfterMutation = useCallback(async (label: string) => {
    try {
      await refreshBackendData(user);
    } catch (error) {
      addToast(
        `${label} saved, but refresh failed`,
        error instanceof Error ? error.message : 'Reload the page to fetch the latest data.',
        'warning',
      );
    }
  }, [addToast, refreshBackendData, user]);

  const navigate = useCallback((route: AppRoute, entityId?: string) => {
    const destination =
      supabase && isAuthenticated && route === 'landing' ? defaultRouteForRole(role) : route;
    if (!canAccessRoute(role, destination)) {
      addToast('Route unavailable', 'Your account does not have access to that workspace.', 'warning');
      return;
    }
    setState((prev) => ({ ...prev, activeRoute: destination }));
    setFocusedEntityId(entityId ?? null);
    setIsNotificationsOpen(false);
    setIsCommandOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [addToast, isAuthenticated, role]);

  const clearFocusedEntity = useCallback(() => {
    setFocusedEntityId(null);
  }, []);

  const loginAs = useCallback(
    (role: UserRole, targetRoute?: AppRoute) => {
      if (supabase) {
        if (role === 'guest') {
          void signInAsGuest('').catch((error: unknown) =>
            addToast(
              'Guest access unavailable',
              error instanceof Error ? error.message : 'Unexpected Supabase error.',
              'error',
            ),
          );
        } else {
          addToast('Sign in with your account', 'Role switching is only available in local demo mode.', 'warning');
        }
        return;
      }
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
    [addToast, signInAsGuest],
  );

  const switchRole = useCallback(
    (role: UserRole) => {
      if (supabase) {
        addToast('Account role is fixed', 'Use an account provisioned for the requested role.', 'warning');
        return;
      }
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

  const logout = useCallback(async () => {
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        addToast('Could not sign out', error.message, 'error');
      }
      return;
    }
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
    async (input: CreateTicketInput): Promise<Ticket | null> => {
      if (supabase) {
        try {
          const created = await createTicketInBackend(user, input);
          await refreshAfterMutation(`Ticket ${created.id}`);
          addToast(`Ticket ${created.id} submitted`, 'Your report is saved to CampusFix.', 'success');
          return created;
        } catch (error) {
          addToast(
            'Ticket could not be submitted',
            error instanceof Error ? error.message : 'Unexpected Supabase error.',
            'error',
          );
          return null;
        }
      }

      const createdAt = new Date().toISOString();
      const slaHours = slaHoursForPriority(input.priority);
      const slaDueAt = new Date(Date.now() + slaHours * 36e5).toISOString();
      const id = generateId('KT');
      const reporter = user;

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
    [addToast, refreshAfterMutation, state.role, user],
  );

  const updateTicket = useCallback(
    async (
      ticketId: string,
      updates: Partial<Pick<Ticket, 'status' | 'priority' | 'assignedToId'>>,
      summary?: string,
    ): Promise<boolean> => {
      if (supabase) {
        try {
          await updateTicketInBackend(ticketId, updates, summary);
          await refreshAfterMutation(`Ticket ${ticketId}`);
          addToast(`Updated ${ticketId}`, summary ?? 'Ticket metadata saved.', 'success');
          return true;
        } catch (error) {
          addToast(
            `Could not update ${ticketId}`,
            error instanceof Error ? error.message : 'Unexpected Supabase error.',
            'error',
          );
          return false;
        }
      }

      const nowIso = new Date().toISOString();
      const actor = user.name;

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
      return true;
    },
    [addToast, refreshAfterMutation, user.name],
  );

  const bulkUpdateTicketStatus = useCallback(
    async (ticketIds: string[], status: TicketStatus): Promise<boolean> => {
      if (supabase) {
        try {
          await bulkUpdateTicketStatusInBackend(ticketIds, status);
          await refreshAfterMutation('Ticket statuses');
          addToast(`Updated ${ticketIds.length} tickets`, `All selected moved to ${status}.`, 'success');
          return true;
        } catch (error) {
          addToast(
            'Could not update selected tickets',
            error instanceof Error ? error.message : 'Unexpected Supabase error.',
            'error',
          );
          return false;
        }
      }

      const idSet = new Set(ticketIds);
      const nowIso = new Date().toISOString();
      const actor = user.name;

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
      return true;
    },
    [addToast, refreshAfterMutation, user.name],
  );

  const addTicketComment = useCallback(
    async (ticketId: string, message: string, isInternal = false): Promise<boolean> => {
      const trimmed = message.trim();
      if (!trimmed) return false;
      if (supabase) {
        try {
          await addTicketCommentInBackend(ticketId, trimmed, isInternal);
          await refreshAfterMutation(`Comment on ${ticketId}`);
          addToast(
            isInternal ? 'Internal note added' : 'Reply posted',
            isInternal ? 'Visible only to Faculty & Admin staff.' : `Added to ${ticketId} thread.`,
            'success',
          );
          return true;
        } catch (error) {
          addToast(
            'Comment could not be saved',
            error instanceof Error ? error.message : 'Unexpected Supabase error.',
            'error',
          );
          return false;
        }
      }

      const nowIso = new Date().toISOString();
      const author = user;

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
      return true;
    },
    [addToast, refreshAfterMutation, user],
  );

  const createLostFoundItem = useCallback(
    async (input: CreateLostFoundInput): Promise<LostFoundItem | null> => {
      if (supabase) {
        try {
          const created = await createLostFoundItemInBackend(user, input);
          await refreshAfterMutation('Lost & Found item');
          addToast('Posted to Lost & Found', `${created.title} is now searchable by the campus.`, 'success');
          return created;
        } catch (error) {
          addToast(
            'Lost & Found item could not be posted',
            error instanceof Error ? error.message : 'Unexpected Supabase error.',
            'error',
          );
          return null;
        }
      }

      const nowIso = new Date().toISOString();
      const author = user;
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
    [addToast, refreshAfterMutation, user],
  );

  const submitClaim = useCallback(
    async (itemId: string, answer: string, note: string): Promise<boolean> => {
      if (supabase) {
        try {
          await submitLostFoundClaimInBackend(itemId, answer, note);
          await refreshAfterMutation('Lost & Found claim');
          addToast('Claim submitted for review', 'The item owner will review your verification answer.', 'success');
          return true;
        } catch (error) {
          addToast(
            'Claim could not be submitted',
            error instanceof Error ? error.message : 'Unexpected Supabase error.',
            'error',
          );
          return false;
        }
      }

      const claimant = user;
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
      return true;
    },
    [addToast, refreshAfterMutation, user],
  );

  const reviewClaim = useCallback(
    async (itemId: string, claimId: string, decision: Exclude<ClaimStatus, 'Pending'>): Promise<boolean> => {
      if (supabase) {
        try {
          await reviewLostFoundClaimInBackend(claimId, decision);
          await refreshAfterMutation(`Claim for ${itemId}`);
          addToast(
            decision === 'Approved' ? 'Claim approved & item marked returned' : 'Claim declined',
            `Updated verification status on ${itemId}.`,
            decision === 'Approved' ? 'success' : 'warning',
          );
          return true;
        } catch (error) {
          addToast(
            'Claim review could not be saved',
            error instanceof Error ? error.message : 'Unexpected Supabase error.',
            'error',
          );
          return false;
        }
      }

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
      return true;
    },
    [addToast, refreshAfterMutation],
  );

  const markNotificationRead = useCallback(async (id: string) => {
    if (supabase) {
      try {
        await markNotificationReadInBackend(id);
        await refreshAfterMutation('Notifications');
      } catch (error) {
        addToast(
          'Notification could not be updated',
          error instanceof Error ? error.message : 'Unexpected Supabase error.',
          'error',
        );
      }
      return;
    }
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((item) =>
        item.id === id ? { ...item, read: true } : item,
      ),
    }));
  }, [addToast, refreshAfterMutation]);

  const markAllNotificationsRead = useCallback(async () => {
    if (supabase) {
      try {
        await markAllNotificationsReadInBackend(user.id);
        await refreshAfterMutation('Notifications');
        addToast('All caught up', 'All notifications marked as read.', 'info');
      } catch (error) {
        addToast(
          'Notifications could not be updated',
          error instanceof Error ? error.message : 'Unexpected Supabase error.',
          'error',
        );
      }
      return;
    }
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((item) => ({ ...item, read: true })),
    }));
    addToast('All caught up', 'All notifications marked as read.', 'info');
  }, [addToast, refreshAfterMutation, user.id]);

  const clearNotifications = useCallback(async () => {
    if (supabase) {
      try {
        await clearNotificationsInBackend(user.id);
        await refreshAfterMutation('Notifications');
      } catch (error) {
        addToast(
          'Notifications could not be cleared',
          error instanceof Error ? error.message : 'Unexpected Supabase error.',
          'error',
        );
      }
      return;
    }
    setState((prev) => ({ ...prev, notifications: [] }));
  }, [addToast, refreshAfterMutation, user.id]);

  const resetDemoData = useCallback(() => {
    if (supabase) {
      addToast('Demo reset is disabled', 'Supabase data is shared and is not reset from this screen.', 'warning');
      return;
    }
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
      role,
      isAuthenticated,
      backendMode: isSupabaseConfigured,
      backendLoading,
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
      signIn,
      signUp,
      signInAsGuest,
      requestPasswordReset,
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
      backendLoading,
      bulkUpdateTicketStatus,
      clearFocusedEntity,
      clearNotifications,
      createLostFoundItem,
      createTicket,
      dismissToast,
      focusedEntityId,
      isAuthenticated,
      isCommandOpen,
      isNotificationsOpen,
      loginAs,
      logout,
      markAllNotificationsRead,
      markNotificationRead,
      navigate,
      requestPasswordReset,
      resetDemoData,
      reviewClaim,
      role,
      state,
      signIn,
      signInAsGuest,
      signUp,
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
