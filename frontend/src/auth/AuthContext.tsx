import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, configureSession } from '../api/client';
import type { AuthResponse, User } from '../api/types';

const STORAGE_KEY = 'eventora.session';

interface StoredSession {
  user: User;
  token: string;
}

interface AuthState {
  user: User | null;
  /** Set when the API rejected the token, so the login page can explain why. */
  sessionExpired: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

/** Reads the JWT's exp claim (no verification; the server does that) to drop stale sessions early. */
function isExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number };
    return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

function readSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    if (!parsed?.token || !parsed.user || isExpired(parsed.token)) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(readSession);
  const [sessionExpired, setSessionExpired] = useState(false);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
  }, []);

  // Logging in or out in another tab applies here too, so a tab never acts as a signed-out user.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY || e.key === null) setSession(readSession());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Keep the API client in step with the session on every render, before children fetch.
  configureSession(session?.token ?? null, () => {
    setSessionExpired(true);
    logout();
  });

  const start = useCallback((res: AuthResponse) => {
    const next = { user: res.user, token: res.token };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage can be disabled; the session still works until the tab closes.
    }
    configureSession(res.token, logout);
    setSessionExpired(false);
    setSession(next);
    return res.user;
  }, [logout]);

  const value = useMemo<AuthState>(
    () => ({
      user: session?.user ?? null,
      sessionExpired,
      login: async (email, password) => start(await api.login({ email, password })),
      register: async (name, email, password) => start(await api.register({ name, email, password })),
      logout,
    }),
    [session, sessionExpired, start, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
