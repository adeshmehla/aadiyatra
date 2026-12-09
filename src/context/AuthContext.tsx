import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getBrowserSupabase, isBrowserSupabaseConfigured } from '../lib/supabase';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  phoneVerified: boolean;
  role: 'customer' | 'hotel_owner' | 'admin';
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthReady: boolean;
  isConfigured: boolean;
  authHeaders: () => Record<string, string>;
  login: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string; user?: AuthUser }>;
  register: (data: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<{
    ok: boolean;
    error?: string;
    user?: AuthUser;
    emailConfirmationRequired?: boolean;
  }>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  updatePassword: (newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
}

const LEGACY_TOKEN_KEY = 'aadiyatra_auth_token_v1';
const AuthContext = createContext<AuthContextValue | null>(null);

async function resolveUserFromSupabaseSession(
  token: string,
  sessionUser: { id: string; email?: string | null; user_metadata?: Record<string, any>; email_confirmed_at?: string | null }
): Promise<AuthUser> {
  // 1. Prefer server-verified profile & role
  try {
    const res = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (data?.user?.id) return data.user as AuthUser;
    }
  } catch {
    // Fallback to direct Supabase profile read below
  }

  // 2. Direct Supabase profile fallback
  const sb = getBrowserSupabase();
  let prof: { role?: string; full_name?: string | null; phone?: string | null } | null = null;
  if (sb) {
    const { data } = await sb
      .from('profiles')
      .select('role, full_name, phone')
      .eq('id', sessionUser.id)
      .maybeSingle();
    prof = data;
  }

  const email = sessionUser.email || '';
  const metaName = String(
    prof?.full_name ||
      sessionUser.user_metadata?.full_name ||
      sessionUser.user_metadata?.name ||
      ''
  ).trim();
  const fallbackName = email ? email.split('@')[0] : 'Traveller';
  const role: AuthUser['role'] =
    prof?.role === 'admin' || prof?.role === 'hotel_owner' ? prof.role : 'customer';

  return {
    id: sessionUser.id,
    email,
    name: metaName || fallbackName,
    phone: String(prof?.phone || sessionUser.user_metadata?.phone || ''),
    phoneVerified: Boolean(sessionUser.email_confirmed_at),
    role,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const supabase = getBrowserSupabase();
  const isConfigured = isBrowserSupabaseConfigured();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  const authHeaders = useCallback((): Record<string, string> => {
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, [token]);

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    // Clear any obsolete pre-Phase-D token key
    try {
      localStorage.removeItem(LEGACY_TOKEN_KEY);
    } catch {
      // ignore
    }

    if (!supabase) {
      setUser(null);
      setToken(null);
      setIsAuthReady(true);
      return null;
    }

    try {
      const { data } = await supabase.auth.getSession();
      const session = data.session;
      if (!session?.access_token || !session.user) {
        setUser(null);
        setToken(null);
        return null;
      }
      setToken(session.access_token);
      const resolved = await resolveUserFromSupabaseSession(session.access_token, session.user);
      setUser(resolved);
      return resolved;
    } catch {
      setUser(null);
      setToken(null);
      return null;
    } finally {
      setIsAuthReady(true);
    }
  }, [supabase]);

  useEffect(() => {
    refreshUser();
    if (!supabase) return;
    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      refreshUser();
    });
    return () => {
      listener.subscription.unsubscribe();
    };
  }, [supabase, refreshUser]);

  const login = async (email: string, password: string) => {
    if (!supabase) {
      return { ok: false, error: 'Authentication service is not configured yet.' };
    }
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error || !data.session?.access_token || !data.user) {
        return { ok: false, error: error?.message || 'Invalid email or password.' };
      }
      setToken(data.session.access_token);
      const resolved = await resolveUserFromSupabaseSession(data.session.access_token, data.user);
      setUser(resolved);
      return { ok: true, user: resolved };
    } catch {
      return { ok: false, error: 'Network error while signing in.' };
    }
  };

  const register = async (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => {
    if (!supabase) {
      return { ok: false, error: 'Account registration is not configured yet.' };
    }
    const cleanPhone = payload.phone.replace(/\D/g, '');
    if (payload.name.trim().length < 2) {
      return { ok: false, error: 'Please enter your full name.' };
    }
    if (cleanPhone.length < 10) {
      return { ok: false, error: 'Please enter a valid 10-digit mobile number.' };
    }

    try {
      const emailRedirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined;
      const { data, error } = await supabase.auth.signUp({
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
        options: {
          emailRedirectTo,
          data: {
            full_name: payload.name.trim(),
            phone: payload.phone.trim(),
          },
        },
      });
      if (error) {
        return { ok: false, error: error.message };
      }
      if (!data.session?.access_token || !data.user) {
        return { ok: true, emailConfirmationRequired: true };
      }
      setToken(data.session.access_token);
      const resolved = await resolveUserFromSupabaseSession(data.session.access_token, data.user);
      setUser(resolved);
      return { ok: true, user: resolved };
    } catch {
      return { ok: false, error: 'Network error while creating account.' };
    }
  };

  const sendPasswordReset = async (email: string) => {
    if (!supabase) {
      return { ok: false, error: 'Password reset service is unavailable.' };
    }
    const redirectTo =
      typeof window !== 'undefined' ? `${window.location.origin}/login?mode=reset` : undefined;
    await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo }).catch(() => null);
    // Neutral response prevents email enumeration
    return {
      ok: true,
      message: 'If an account matches that email, a password reset link has been sent.',
    };
  };

  const updatePassword = async (newPassword: string) => {
    if (!supabase) {
      return { ok: false, error: 'Authentication service is unavailable.' };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return { ok: false, error: error.message };
    await refreshUser();
    return { ok: true };
  };

  const logout = async () => {
    try {
      if (supabase) await supabase.auth.signOut();
    } catch {
      // ignore
    }
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    try {
      localStorage.removeItem(LEGACY_TOKEN_KEY);
    } catch {
      // ignore
    }
    setUser(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthReady,
        isConfigured,
        authHeaders,
        login,
        register,
        sendPasswordReset,
        updatePassword,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
