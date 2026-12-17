"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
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
  Sparkles,
  Target,
  User,
  Users,
  X,
} from "lucide-react";
import { BRAND } from "@/lib/brand";
import ThemeToggleButton from "@/components/common/ThemeToggleButton";
import { useOptionalPrepFordAi } from "@/components/ai/PrepFordAiContext";
import { getFrontendDataService } from "@/lib/frontend-data/service";
import type {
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

const IS_DEV_MODE = process.env.NODE_ENV !== "production";

export function PrepFordWorkspaceNav({ pathwaySlug }: { pathwaySlug: PathwaySlug }) {
  const pathname = usePathname();
  const router = useRouter();
  const ai = useOptionalPrepFordAi();
  const base = `/dashboards/${pathwaySlug}`;
  const isRn = pathwaySlug === "nclex-rn";

  const [user, setUser] = useState<FrontendUserProfile | null>(null);
  const [notifications, setNotifications] = useState<FrontendNotification[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const loadHeaderState = useCallback(async () => {
    const svc = getFrontendDataService();
    const expectedPathway = isRn ? "NCLEX_RN" : "NCLEX_PN";
    let u = await svc.getActiveUser();
    if (svc.isSimulated && u && u.pathway !== expectedPathway) {
      u = await svc.signInAsDevRole(isRn ? "learner_rn" : "learner_pn");
    }
    const notifs = await svc.listNotifications();
    setUser(u);
    setNotifications(notifs);
  }, [isRn]);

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
    { label: "Community", href: `${base}/vista/community`, icon: Users, group: "core" },
    { label: "Study Library", href: `${base}/vista/study/hub`, icon: BookOpen, group: "study" },
    { label: "Flashcards", href: `${base}/vista/study/flashcards`, icon: Sparkles, group: "study" },
    { label: "Notes", href: `${base}/vista/study/notes`, icon: FileText, group: "study" },
    { label: "Bookmarks", href: `${base}/vista/study/bookmarks`, icon: Bookmark, group: "study" },
    { label: "Videos", href: `${base}/vista/study/videos`, icon: PlaySquare, group: "study" },
    { label: "Plans", href: `${base}/vista/subscriptions`, icon: CreditCard, group: "account" },
    { label: "Profile", href: `${base}/vista/profile`, icon: User, group: "account" },
    { label: "Support", href: `${base}/vista/support`, icon: HelpCircle, group: "account" },
  ];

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
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:px-6">
        {/* Brand Logo + Pathway Badge + Mobile Trigger */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle workspace navigation"
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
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

      {/* Desktop Horizontal Nav Strip */}
      <nav
        aria-label="Learner workspace navigation"
        className="hidden border-t border-slate-100 lg:block dark:border-slate-800/80"
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-1 px-4 py-1.5 sm:px-6">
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
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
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
          className="border-t border-slate-200 bg-white px-3 py-3 lg:hidden dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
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
                  onClick={() => setMobileOpen(false)}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${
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
          </div>
        </nav>
      )}
    </header>
  );
}
