"use client";

import * as React from "react";
import { useCurrentSystemUser } from "@/lib/hooks/users/account/current/useCurrentSystemUser";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  displayName: string;
  role: string;
  pathway: "rn" | "pn";
  picture?: string;
  provider?: string;
  activePlan?: string;
  targetExamDate?: string;
}

export interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login?: (data: unknown) => Promise<{ success: boolean; user?: AuthUser; error?: string }>;
  logout?: () => Promise<void>;
  refreshSession?: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  isLoading: false,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { user: sysUser, loading: sysLoading } = useCurrentSystemUser();

  const user: AuthUser | null = React.useMemo(() => {
    if (!sysUser) return null;
    const email = (sysUser as { email?: string }).email || "";
    const name = (sysUser as { name?: string; username?: string }).name || (sysUser as { username?: string }).username || "Candidate";
    return {
      id: String((sysUser as { id?: string | number }).id || ""),
      email,
      name,
      displayName: name,
      role: "learner",
      pathway: "rn",
    };
  }, [sysUser]);

  const value: AuthContextType = {
    user,
    isAuthenticated: Boolean(user),
    isLoading: sysLoading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const context = React.useContext(AuthContext);
  return context;
}
