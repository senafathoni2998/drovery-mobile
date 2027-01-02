import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { t } from '@/i18n';
import { api, ApiError, setOnLogout } from '@/services/api/apiClient';
import { saveTokens, getTokens, clearTokens } from '@/services/api/tokenStorage';
import type { AuthResponse, ApiUser } from '@/services/api/types';
import { registeredPushToken } from '@/services/notifications/push';
import { reasonOf } from '@/hooks/useLoaded';

interface AuthState {
  user: ApiUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  /** There is a stored session, but the server could not be asked about it. */
  isUnreachable: boolean;
}

const SIGNED_OUT: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  isUnreachable: false,
};
const signedIn = (user: ApiUser): AuthState => ({ ...SIGNED_OUT, user, isAuthenticated: true });

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (
    name: string,
    email: string,
    password: string,
    referralCode?: string,
  ) => Promise<{ success: true } | { success: false; error: string; code?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  /** Picks up the stored session: on start, and again after `isUnreachable`. */
  restoreSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ ...SIGNED_OUT, isLoading: true });

  const logout = useCallback(async () => {
    // Revoke the refresh token server-side (best-effort), then always clear locally.
    try {
      const { refreshToken } = await getTokens();
      if (refreshToken) {
        const pushToken = registeredPushToken();
        await api.post(
          '/auth/logout',
          // Or this phone goes on getting the notifications of this account.
          { refreshToken, ...(pushToken && { pushToken }) },
          { skipAuth: true },
        );
      }
    } catch {
      // ignore — logout must succeed locally regardless
    }
    await clearTokens();
    setState(SIGNED_OUT);
  }, []);

  // Register logout callback for apiClient to call on token expiry
  useEffect(() => {
    setOnLogout(() => {
      logout();
    });
  }, [logout]);

  const restoreSession = useCallback(async () => {
    try {
      const { accessToken } = await getTokens();
      if (!accessToken) {
        setState(SIGNED_OUT);
        return;
      }

      setState(signedIn(await api.get<ApiUser>('/users/me')));
    } catch (error) {
      // Only the server's "no" ends a session. Without a signal, or with the server in
      // trouble, the tokens stay and the app offers to try again.
      if (error instanceof ApiError && error.status !== 401) {
        setState({ ...SIGNED_OUT, isUnreachable: true });
        return;
      }
      await clearTokens();
      setState(SIGNED_OUT);
    }
  }, []);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const res = await api.post<AuthResponse>('/auth/login', { email, password }, { skipAuth: true });
      await saveTokens(res.accessToken, res.refreshToken);

      // Fetch full user profile
      const user = await api.get<ApiUser>('/users/me');
      setState(signedIn(user));
      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : t('Login failed');
      return { success: false, error: message };
    }
  }, []);

  const signup = useCallback<AuthContextValue['signup']>(async (name, email, password, referralCode) => {
    try {
      const res = await api.post<AuthResponse>(
        '/auth/signup',
        { name, email, password, ...(referralCode && { referralCode }) },
        { skipAuth: true },
      );
      await saveTokens(res.accessToken, res.refreshToken);

      const user = await api.get<ApiUser>('/users/me');
      setState(signedIn(user));
      return { success: true };
    } catch (error) {
      const code = error instanceof ApiError ? error.code : undefined;
      return { success: false, error: reasonOf(error), code };
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const user = await api.get<ApiUser>('/users/me');
      setState(prev => ({ ...prev, user }));
    } catch {
      // Silently fail - user data stays stale
    }
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, signup, logout, refreshUser, restoreSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
