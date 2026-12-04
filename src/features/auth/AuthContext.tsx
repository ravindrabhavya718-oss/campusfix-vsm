import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { env } from '../../lib/env';
import { getSupabaseClient } from '../../lib/supabase';
import { normalizeError } from '../../lib/errors';
import { getPrimaryRole, hasPermission, type PermissionKey } from '../../lib/rbac';
import type { AppRole, InstitutionSettings, UserProfile } from '../../types/domain';

interface AuthContextValue {
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  roles: AppRole[];
  primaryRole: AppRole;
  departmentIds: string[];
  settings: InstitutionSettings | null;
  authError: string | null;
  can: (permission: PermissionKey) => boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [departmentIds, setDepartmentIds] = useState<string[]>([]);
  const [settings, setSettings] = useState<InstitutionSettings | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadAccountState = useCallback(async (activeSession: Session | null) => {
    if (!env.isConfigured) {
      setLoading(false);
      return;
    }

    const supabase = getSupabaseClient();
    setAuthError(null);

    try {
      const { data: settingsRow } = await supabase
        .from('institution_settings')
        .select('*')
        .limit(1)
        .maybeSingle<InstitutionSettings>();

      if (settingsRow) {
        setSettings(settingsRow);
      }

      if (!activeSession?.user) {
        setProfile(null);
        setRoles([]);
        setDepartmentIds([]);
        setLoading(false);
        return;
      }

      const [profileRes, rolesRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', activeSession.user.id).maybeSingle(),
        supabase
          .from('user_roles')
          .select('role, department_id, is_active')
          .eq('user_id', activeSession.user.id)
          .eq('is_active', true),
      ]);

      if (profileRes.error) throw profileRes.error;
      if (rolesRes.error) throw rolesRes.error;

      setProfile((profileRes.data as UserProfile | null) ?? null);
      const roleRows = (rolesRes.data ?? []) as Array<{
        role: AppRole;
        department_id: string | null;
      }>;
      setRoles(Array.from(new Set(roleRows.map((r) => r.role))));
      setDepartmentIds(
        Array.from(new Set(roleRows.map((r) => r.department_id).filter((d): d is string => Boolean(d)))),
      );
    } catch (err) {
      setAuthError(normalizeError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!env.isConfigured) {
      setLoading(false);
      return;
    }

    const supabase = getSupabaseClient();

    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      void loadAccountState(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      void loadAccountState(nextSession);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [loadAccountState]);

  const refreshProfile = useCallback(async () => {
    await loadAccountState(session);
  }, [loadAccountState, session]);

  const signOut = useCallback(async () => {
    if (!env.isConfigured) return;
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setRoles([]);
    setDepartmentIds([]);
  }, []);

  const primaryRole = useMemo(() => getPrimaryRole(roles), [roles]);

  const can = useCallback(
    (permission: PermissionKey) => {
      if (!profile || profile.account_status !== 'active') return false;
      return hasPermission(roles, permission);
    },
    [profile, roles],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      loading,
      session,
      user: session?.user ?? null,
      profile,
      roles,
      primaryRole,
      departmentIds,
      settings,
      authError,
      can,
      refreshProfile,
      signOut,
    }),
    [loading, session, profile, roles, primaryRole, departmentIds, settings, authError, can, refreshProfile, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
