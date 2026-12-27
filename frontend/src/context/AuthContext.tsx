import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { adminAuthApi } from '../services/api';
import type { AdminUser } from '../types';

interface AuthContextValue {
  token: string | null;
  admin: AdminUser | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  setupAdmin: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// Auth token lives strictly in React memory (never localStorage/sessionStorage)
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [admin, setAdmin] = useState<AdminUser | null>(null);

  const login = useCallback(async (email: string, password: string) => {
    const res = await adminAuthApi.login({ email, password });
    setToken(res.data.token);
    setAdmin(res.data.admin);
  }, []);

  const setupAdmin = useCallback(async (name: string, email: string, password: string) => {
    const res = await adminAuthApi.setup({ name, email, password });
    setToken(res.data.token);
    setAdmin(res.data.admin);
  }, []);

  const logout = useCallback(async () => {
    if (token) {
      try {
        await adminAuthApi.logout(token);
      } catch {
        // ignore logout network errors
      }
    }
    setToken(null);
    setAdmin(null);
  }, [token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      admin,
      isAuthenticated: Boolean(token && admin),
      login,
      setupAdmin,
      logout,
    }),
    [token, admin, login, setupAdmin, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
