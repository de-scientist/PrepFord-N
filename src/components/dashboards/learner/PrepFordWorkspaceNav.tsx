"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Bookmark,
  CheckCheck,
  CreditCard,
  FileText,
  FlaskConical,
  HelpCircle,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  PlaySquare,
  Shield,
  Sparkles,
  Target,
  User,
  X,
} from "lucide-react";
import { getFrontendDataService } from "@/lib/frontend-data/service";
import type {
  DevUserRole,
  FrontendNotification,
  FrontendUserProfile,
  PathwaySlug,
} from "@/lib/frontend-data/types";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  group: "core" | "assessments" | "study" | "account";
}

export function PrepFordWorkspaceNav({ pathwaySlug }: { pathwaySlug: PathwaySlug }) {
  const pathname = usePathname();
  const router = useRouter();
  const base = `/dashboards/${pathwaySlug}`;
  const isRn = pathwaySlug === "nclex-rn";

  const [user, setUser] = useState<FrontendUserProfile | null>(null);
  const [notifications, setNotifications] = useState<FrontendNotification[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const loadHeaderState = useCallback(async () => {
    const svc = getFrontendDataService();
    const [u, notifs] = await Promise.all([svc.getActiveUser(), svc.listNotifications()]);
    setUser(u);
    setNotifications(notifs);
  }, []);

  useEffect(() => {
    loadHeaderState();
  }, [loadHeaderState, pathname]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems: NavItem[] = [
    { label: "Dashboard", href: base, icon: LayoutDashboard, group: "core" },
    { label: "CAT", href: `${base}/vista/assessment/cat`, icon: Activity, group: "assessments" },
    { label: "RAT", href: `${base}/vista/assessment/rat`, icon: Award, group: "assessments" },
    { label: "StandAlone", href: `${base}/vista/assessment/standalone`, icon: Target, group: "assessments" },
    { label: "Client Needs", href: `${base}/vista/client-needs`, icon: Layers, group: "core" },
    { label: "Performance", href: `${base}/vista/performance`, icon: BarChart3, group: "core" },
    { label: "Study Library", href: `${base}/vista/study/hub`, icon: BookOpen, group: "study" },
    { label: "Flashcards", href: `${base}/vista/study/flashcards`, icon: Sparkles, group: "study" },
    { label: "Notes", href: `${base}/vista/study/notes`, icon: FileText, group: "study" },
    { label: "Bookmarks", href: `${base}/vista/study/bookmarks`, icon: Bookmark, group: "study" },
    { label: "Videos", href: `${base}/vista/study/videos`, icon: PlaySquare, group: "study" },
    { label: "Plans", href: `${base}/vista/subscriptions`, icon: CreditCard, group: "account" },
    { label: "Profile", href: `${base}/vista/profile`, icon: User, group: "account" },
    { label: "Support", href: `${base}/vista/support`, icon: HelpCircle, group: "account" },
  ];

  const handleRoleSwitch = async (role: DevUserRole) => {
    const svc = getFrontendDataService();
    const nextUser = await svc.signInAsDevRole(role);
    setUser(nextUser);
    if (role === "admin" || role === "exam_manager" || role === "content_manager") {
      router.push("/dashboards/admin");
    } else if (role === "learner_pn") {
      router.push("/dashboards/nclex-pn");
    } else {
      router.push("/dashboards/nclex-rn");
    }
  };

  const handleSignOut = async () => {
    await getFrontendDataService().signOut();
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
    <div className="border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Pathway Badge + Mobile Trigger */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle workspace navigation"
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <Link
            href={base}
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold tracking-wide ${
              isRn
                ? "bg-[#142B4A] text-white dark:bg-sky-600"
                : "bg-teal-700 text-white dark:bg-teal-600"
            }`}
          >
            <span>{isRn ? "NCLEX-RN" : "NCLEX-PN"}</span>
            <span className="opacity-75">Workspace</span>
          </Link>

          <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200">
            <FlaskConical className="h-3 w-3" />
            Dev Mode
          </span>
        </div>

        {/* Right Controls: Role Switcher, Admin Link, Notifications, Sign Out */}
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="dev-role-switcher">
            Switch development identity
          </label>
          <select
            id="dev-role-switcher"
            value={user?.role ?? (isRn ? "learner_rn" : "learner_pn")}
            onChange={(e) => handleRoleSwitch(e.target.value as DevUserRole)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="learner_rn">RN Learner (Amara)</option>
            <option value="learner_pn">PN Learner (Daniel)</option>
            <option value="admin">Admin Console</option>
          </select>

          <Link
            href="/dashboards/admin"
            className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Shield className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
            Admin
          </Link>

          {/* Notifications Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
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
                className="absolute right-0 z-50 mt-2 w-80 max-w-[90vw] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900"
              >
                <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    Notifications
                  </span>
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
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
                              className="shrink-0 text-[11px] font-semibold text-teal-700 hover:underline dark:text-teal-400"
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
            title="Sign out of dev session"
            aria-label="Sign out"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Desktop Horizontal Nav Strip */}
      <nav
        aria-label="Learner workspace navigation"
        className="hidden border-t border-slate-100 lg:block dark:border-slate-800/80"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-1.5 sm:px-6">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === base
                ? pathname === base
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#142B4A] text-white dark:bg-teal-600"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Mobile Collapsible Nav */}
      {mobileOpen && (
        <nav
          aria-label="Mobile workspace navigation"
          className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = item.href === base ? pathname === base : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${
                    active
                      ? "bg-[#142B4A] text-white dark:bg-teal-600"
                      : "bg-slate-50 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
            <Link
              href="/dashboards/admin"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200"
            >
              <Shield className="h-4 w-4 shrink-0 text-teal-600" />
              <span>Admin Console</span>
            </Link>
          </div>
        </nav>
      )}
    </div>
  );
}
