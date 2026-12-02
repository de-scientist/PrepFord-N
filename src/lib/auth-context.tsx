"use client";

import * as React from "react";
import { useCurrentSystemUser } from "@/lib/hooks/users/account/current/useCurrentSystemUser";
import { logout } from "@/lib/services/auth/logoutService";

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

function inferPathway(sysUser: Record<string, unknown>): "rn" | "pn" {
  const candidates = [
    sysUser.pathway,
    sysUser.programSegment,
    sysUser.dashboardName,
    sysUser.programName,
  ]
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.toLowerCase());
  if (candidates.some((c) => c.includes("pn") || c.includes("lpn") || c.includes("practical"))) {
    return "pn";
  }
  return "rn";
}

function inferRole(sysUser: Record<string, unknown>): string {
  const direct = sysUser.role;
  if (typeof direct === "string" && direct.trim()) return direct.trim().toLowerCase();
  const roles = sysUser.roles;
  if (Array.isArray(roles) && roles.length > 0) {
    const first = roles[0];
    if (typeof first === "string" && first.trim()) return first.trim().toLowerCase();
    if (first && typeof first === "object" && "name" in first && typeof (first as { name?: unknown }).name === "string") {
      return ((first as { name: string }).name).trim().toLowerCase();
    }
  }
  return "learner";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { user: sysUser, loading: sysLoading, refetch } = useCurrentSystemUser() as {
    user: Record<string, unknown> | null;
    loading: boolean;
    refetch?: () => Promise<void>;
  };

  const user: AuthUser | null = React.useMemo(() => {
    if (!sysUser) return null;
    const email = typeof sysUser.email === "string" ? sysUser.email : "";
    const name =
      (typeof sysUser.name === "string" && sysUser.name.trim()) ||
      (typeof sysUser.username === "string" && sysUser.username.trim()) ||
      (typeof sysUser.userName === "string" && sysUser.userName.trim()) ||
      "Candidate";
    return {
      id: String(sysUser.id ?? sysUser.guidId ?? ""),
      email,
      name,
      displayName: name,
      role: inferRole(sysUser),
      pathway: inferPathway(sysUser),
      picture: typeof sysUser.picture === "string" ? sysUser.picture : undefined,
      provider: typeof sysUser.provider === "string" ? sysUser.provider : undefined,
    };
  }, [sysUser]);

  const handleLogout = React.useCallback(async () => {
    try {
      await logout("distinct", "web");
    } finally {
      if (refetch) {
        await refetch().catch(() => {});
      }
    }
  }, [refetch]);

  const handleRefreshSession = React.useCallback(async () => {
    if (refetch) {
      await refetch();
    }
  }, [refetch]);

  const value: AuthContextType = {
    user,
    isAuthenticated: Boolean(user),
    isLoading: sysLoading,
    logout: handleLogout,
    refreshSession: handleRefreshSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  return React.useContext(AuthContext);
}
