'use client'

import type { User, Assessment } from '@/types'
import { createContext, useContext, useState, useEffect, useCallback, useMemo , type ReactNode } from 'react';
import { api, setUnauthorizedHandler } from '../services/api';

const AuthContext = createContext<any>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('hercycle_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(() => !localStorage.getItem('hercycle_user'));

  const logout = useCallback(() => {
    setUser(null);
    // Only call the server if there was a session to end.
    if (localStorage.getItem('hercycle_user')) api.logout().catch(() => {});
    localStorage.removeItem('hercycle_user');
        localStorage.removeItem('hercycle_last_assessment');
    localStorage.removeItem('hercycle_synced_assessment');
  }, []);

  // Any authenticated API call that returns 401 (expired/revoked token)
  // logs the user out, instead of each caller having to remember to.
  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Background verification on app mount
  useEffect(() => {
    let isMounted = true;

    async function verifyAndSyncSession() {
      // Clear what the old name + phone login left behind.
      localStorage.removeItem('hercycle_token');
      localStorage.removeItem('hercycle_saved_profiles');
      if (!localStorage.getItem('hercycle_user')) {
        if (isMounted) setLoading(false);
        return;
      }

      try {
        const data = await api.getMe();
        if (isMounted && data && data.user) {
          const syncedUser = {
            ...data.user,
            latestAssessment: data.latestAssessment || null,
          };
          setUser(syncedUser);
          localStorage.setItem('hercycle_user', JSON.stringify(syncedUser));
        }
      } catch (err) {
        console.warn('Session background sync notice:', err.message);
        // Decide by HTTP status, not by the wording of the error message.
        if (err.status === 401 || err.status === 403) {
          if (isMounted) logout();
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    verifyAndSyncSession();

    return () => {
      isMounted = false;
    };
  }, [logout]);

  const saveAuth = useCallback((newUser: User, latestAssessment: Assessment | null = null) => {
    const fullUser = {
      ...newUser,
      latestAssessment: latestAssessment || newUser?.latestAssessment || null,
    };

    setUser(fullUser);

    if (fullUser) {
      localStorage.setItem('hercycle_user', JSON.stringify(fullUser));
    }
    if (latestAssessment) {
      localStorage.setItem('hercycle_last_assessment', JSON.stringify(latestAssessment));
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      saveAuth,
      logout,
      isAuthenticated: Boolean(user),
    }),
    [user, loading, saveAuth, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
