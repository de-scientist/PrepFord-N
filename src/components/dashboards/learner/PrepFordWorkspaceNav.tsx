"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  FlaskConical,
  LogOut,
  Menu,
  Sparkles,
  X,
} from "lucide-react";
import { BRAND } from "@/lib/brand";
import ThemeToggleButton from "@/components/common/ThemeToggleButton";
import { useOptionalPrepFordAi } from "@/components/ai/PrepFordAiContext";
import { useOptionalDashboardSidebar } from "./DashboardSidebarContext";
import { getFrontendDataService } from "@/lib/frontend-data/service";
import { dynamicLogoutService } from "@/lib/services/auth/logoutService";
import type {
  FrontendNotification,
  FrontendUserProfile,
  PathwaySlug,
} from "@/lib/frontend-data/types";

const IS_DEV_MODE = process.env.NODE_ENV !== "production";

export function PrepFordWorkspaceNav({ pathwaySlug }: { pathwaySlug: PathwaySlug }) {
  const pathname = usePathname();
  const router = useRouter();
  const ai = useOptionalPrepFordAi();
  const sidebar = useOptionalDashboardSidebar();
  const base = `/dashboards/${pathwaySlug}`;
  const isRn = pathwaySlug === "nclex-rn";

  const [user, setUser] = useState<FrontendUserProfile | null>(null);
  const [notifications, setNotifications] = useState<FrontendNotification[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);

  const loadHeaderState = useCallback(async () => {
    try {
      const svc = getFrontendDataService();
      const expectedPathway = isRn ? "NCLEX_RN" : "NCLEX_PN";
      let u = await svc.getActiveUser().catch(() => null);
      if (svc.isSimulated && u && u.pathway !== expectedPathway) {
        u = await svc.signInAsDevRole(isRn ? "learner_rn" : "learner_pn");
      }
      const notifs = await svc.listNotifications().catch(() => []);
      setUser(u);
      setNotifications(notifs);
    } catch {
      // Fail gracefully when live notification provider is unavailable
    }
  }, [isRn]);

  useEffect(() => {
    loadHeaderState();
  }, [loadHeaderState, pathname]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleSignOut = async () => {
    const svc = getFrontendDataService();
    if (svc.isSimulated) {
      await svc.signOut();
    } else {
      await dynamicLogoutService(isRn ? "nclex-rn" : "nclex-pn", "distinct");
    }
    setUser(null);
    router.push("/auth/login");
  };

  const handleMarkRead = async (id: string) => {
    await getFrontendDataService().markNotificationRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const handleMarkAllRead = async () => {
    await getFrontendDataService().markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:px-6">
        {/* Brand Logo + Pathway Badge + Mobile Trigger */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => sidebar?.toggleMobile()}
            aria-label="Toggle workspace navigation"
            aria-expanded={sidebar?.mobileOpen ?? false}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            {sidebar?.mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <Link
            href={base}
            className="inline-flex min-w-0 items-center gap-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
            aria-label={`${BRAND.fullName} ${isRn ? "NCLEX-RN" : "NCLEX-PN"} workspace`}
          >
            <Image
              src={BRAND.logo.assetPath}
              alt={BRAND.logo.alt}
              width={28}
              height={28}
              className="h-7 w-7 shrink-0 rounded-lg object-contain"
            />
            <span className="hidden sm:inline text-sm font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
              {BRAND.fullName}
            </span>
          </Link>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide ${
              isRn
                ? "bg-[#142B4A] text-white dark:bg-sky-600"
                : "bg-teal-700 text-white dark:bg-teal-600"
            }`}
          >
            <span>{isRn ? "NCLEX-RN" : "NCLEX-PN"}</span>
          </span>

          {IS_DEV_MODE && (
            <span
              title="Frontend development simulation mode"
              className="hidden md:inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <FlaskConical className="h-3 w-3" />
              Dev Preview
            </span>
          )}
        </div>

        {/* Right Controls: PrepFord AI, Theme, Learner Name, Notifications, Sign Out */}
        <div className="flex items-center gap-2">
          {ai && (
            <button
              type="button"
              onClick={() => ai.openAi()}
              aria-label="Open PrepFord AI Companion"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A6265] px-2.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#193B42] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#F5EDE2]" />
              <span className="hidden sm:inline">PrepFord AI</span>
            </button>
          )}
          <ThemeToggleButton />
          {user && (
            <Link
              href={`${base}/vista/profile`}
              className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-teal-600 text-[10px] font-bold text-white">
                {user.avatarInitials}
              </span>
              <span className="max-w-[130px] truncate">{user.fullName}</span>
            </Link>
          )}

          {/* Notifications Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div
                role="dialog"
                aria-label="Notifications panel"
                className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900"
              >
                <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    Notifications
                  </span>
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400 cursor-pointer"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                </div>
                <div className="max-h-72 space-y-2 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">No notifications.</p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`rounded-xl border p-2.5 text-xs transition ${
                          n.read
                            ? "border-slate-100 bg-slate-50/50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400"
                            : "border-teal-200 bg-teal-50/60 text-slate-900 dark:border-teal-800 dark:bg-teal-950/30 dark:text-slate-100"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold">{n.title}</p>
                          {!n.read && (
                            <button
                              type="button"
                              onClick={() => handleMarkRead(n.id)}
                              className="shrink-0 text-[11px] font-semibold text-teal-700 hover:underline dark:text-teal-400 cursor-pointer"
                            >
                              Read
                            </button>
                          )}
                        </div>
                        <p className="mt-0.5 leading-relaxed opacity-90">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            title="Sign out"
            aria-label="Sign out"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

    </header>
  );
}
