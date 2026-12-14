"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import * as authApi from "@/lib/api/auth";
import type { User } from "@/lib/types";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  /** Re-fetch the current profile from the API (roles are always fresh). */
  refresh: () => Promise<User | null>;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (payload: authApi.SignUpPayload) => Promise<User>;
  signOut: () => Promise<void>;
  updateProfile: (payload: authApi.ProfileUpdatePayload) => Promise<User>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const me = await authApi.getMe();
      setUser(me);
      return me;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const handleUnauthorized = () => setUser(null);
    window.addEventListener("fixmate:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("fixmate:unauthorized", handleUnauthorized);
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    await authApi.signIn(email, password);
    const me = await authApi.getMe();
    setUser(me);
    return me;
  }, []);

  const signUp = useCallback(async (payload: authApi.SignUpPayload) => {
    await authApi.signUp(payload);
    const me = await authApi.getMe();
    setUser(me);
    return me;
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authApi.signOut();
    } finally {
      setUser(null);
    }
  }, []);

  const updateProfile = useCallback(async (payload: authApi.ProfileUpdatePayload) => {
    const updated = await authApi.updateProfile(payload);
    setUser(updated);
    return updated;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, refresh, signIn, signUp, signOut, updateProfile }),
    [user, loading, refresh, signIn, signUp, signOut, updateProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
