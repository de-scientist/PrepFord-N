"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  Bookmark,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FileText,
  GraduationCap,
  Headset,
  HelpCircle,
  Layers,
  LayoutDashboard,
  ListChecks,
  PlaySquare,
  Sparkles,
  Target,
  User,
  Users,
  X,
} from "lucide-react";
import { useOptionalPrepFordAi } from "@/components/ai/PrepFordAiContext";
import { getFrontendDataService } from "@/lib/frontend-data/service";
import type { NclexPathwayId, PathwaySlug } from "@/lib/frontend-data/types";
import { renderSystemSessionHeaders } from "@/lib/services/partial/helper/systemSessionHeaders";
import { resolveNclexPathway } from "@/lib/config/nclexProgramIdentity";
import { useDashboardSidebar } from "./DashboardSidebarContext";
import {
  getDashboardNavGroups,
  getPathwayMetadata,
  isNavItemActive,
  resolveDashboardPathway,
  type DashboardNavIconKey,
} from "./dashboardNavigation";

const ICON_MAP: Record<DashboardNavIconKey, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  "client-needs": Layers,
  performance: BarChart3,
  cat: Activity,
  rat: Award,
  standalone: Target,
  reports: FileText,
  "study-hub": BookOpen,
  subjects: GraduationCap,
  flashcards: Sparkles,
  notes: FileText,
  bookmarks: Bookmark,
  videos: PlaySquare,
  "cheat-sheets": FileText,
  schedule: Calendar,
  qotd: HelpCircle,
  "case-studies": ClipboardList,
  "question-types": ListChecks,
  ai: Sparkles,
  community: Users,
  support: Headset,
  plans: CreditCard,
  profile: User,
};

export function PrepFordDashboardSidebar({
  pathwaySlug,
}: {
  pathwaySlug: PathwaySlug;
}) {
  const pathname = usePathname();
  const ai = useOptionalPrepFordAi();
  const { mobileOpen, setMobileOpen, collapsed, toggleCollapsed } = useDashboardSidebar();

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<{
    id: string;
    pathway: NclexPathwayId | null;
    planStatus?: "active" | "trial" | "none";
  } | null>(null);
  const [sessionProgramId, setSessionProgramId] = useState<number | string | null>(null);
  const [authenticatedSession, setAuthenticatedSession] = useState(false);
  const [sessionPlanStatus, setSessionPlanStatus] = useState<"active" | "trial" | "none">("none");
  const [isSimulated, setIsSimulated] = useState(false);

  const loadLearnerContext = useCallback(async () => {
    setLoading(true);
    try {
      const svc = getFrontendDataService();
      setIsSimulated(svc.isSimulated);
      const activeUser = await svc.getActiveUser().catch(() => null);
      if (activeUser) {
        const authoritativePathway = svc.isSimulated
          ? activeUser.pathway
          : (activeUser.declaredPathway ?? null);
        setUser({
          id: activeUser.id,
          pathway: authoritativePathway,
          planStatus: activeUser.planStatus,
        });
        setAuthenticatedSession(true);
        setLoading(false);
        return;
      }

      // In live mode, resolve the authenticated learner from /api/auth/session
      const headers = renderSystemSessionHeaders() as Record<string, string>;
      if (headers["x-casto-line"] && headers["x-casto-badge"]) {
        const res = await fetch("/api/auth/session", {
          method: "GET",
          headers,
          cache: "no-store",
        }).catch(() => null);
        if (res && res.ok) {
          const raw = (await res.json().catch(() => null)) as Record<string, unknown> | null;
          type SessionUserRecord = {
            id?: string | number;
            guidId?: string;
            email?: string;
            programId?: number | string;
            programGuidId?: string;
            pathway?: string;
            segment?: string;
            programSegment?: string;
            planStatus?: string;
          };
          const candidate = (
            raw?.user ??
            raw?.data ??
            (raw && (raw.id || raw.guidId || raw.email) ? raw : null)
          ) as SessionUserRecord | null;

          const isLoggedIn = Boolean(raw?.logged_in === true || candidate);
          setAuthenticatedSession(isLoggedIn);

          if (candidate) {
            if (candidate.planStatus === "active") {
              setSessionPlanStatus("active");
            }
            const explicitProgram =
              candidate.pathway ??
              candidate.segment ??
              candidate.programSegment ??
              candidate.programGuidId ??
              candidate.programId;
            const resolved = resolveNclexPathway(explicitProgram, "program") ?? null;
            setSessionProgramId(candidate.programId ?? candidate.programGuidId ?? null);
            if (resolved) {
              setUser({
                id: String(candidate.guidId || candidate.id || "session-learner"),
                pathway: resolved,
                planStatus: candidate.planStatus === "active" ? "active" : "none",
              });
            }
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLearnerContext();
  }, [loadLearnerContext, pathname]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, setMobileOpen]);

  // Prevent background scroll and handle Escape key when mobile drawer is open
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen, setMobileOpen]);

  const resolution = useMemo(
    () =>
      resolveDashboardPathway({
        loading,
        user,
        programId: sessionProgramId,
        authenticated: authenticatedSession,
        isSimulated,
        routePathwaySlug: pathwaySlug,
      }),
    [loading, user, sessionProgramId, authenticatedSession, isSimulated, pathwaySlug]
  );

  const navGroups = useMemo(() => {
    if (!resolution.pathway) return [];
    const effectivePlan = user?.planStatus ?? sessionPlanStatus;
    return getDashboardNavGroups(resolution.pathway, {
      subscriptionTier: effectivePlan === "active" ? "active" : "free",
    });
  }, [resolution.pathway, user?.planStatus, sessionPlanStatus]);

  const pathwayMeta = resolution.pathway ? getPathwayMetadata(resolution.pathway) : null;
  const baseHref = pathwayMeta ? `/dashboards/${pathwayMeta.slug}` : `/dashboards/${pathwaySlug}`;

  const renderNavBody = (isMobileDrawer: boolean) => {
    const showLabels = isMobileDrawer || !collapsed;

    if (resolution.status === "loading") {
      return (
        <div className="space-y-3 p-3" aria-label="Loading pathway navigation">
          <div className="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-9 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/80"
            />
          ))}
        </div>
      );
    }

    if (resolution.status === "unresolved" || !pathwayMeta) {
      return (
        <div className="p-3">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
            <div className="flex items-center gap-2 font-bold">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {showLabels && <span>Pathway Unavailable</span>}
            </div>
            {showLabels && (
              <>
                <p className="mt-1.5 leading-relaxed opacity-90">
                  Sign in with an authorized RN or PN learner account to load your pathway navigation.
                </p>
                <Link
                  href={`/auth/login?next=${encodeURIComponent(pathname || baseHref)}&pathway=${
                    pathwaySlug === "nclex-pn" ? "NCLEX_PN" : "NCLEX_RN"
                  }`}
                  className="mt-2.5 inline-flex w-full items-center justify-center rounded-lg bg-[#0A6265] px-3 py-1.5 font-semibold text-white hover:bg-[#193B42]"
                >
                  Candidate Sign In
                </Link>
              </>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-1 flex-col justify-between gap-4 p-3">
        <div className="space-y-4">
          {/* Pathway Context Card */}
          <div
            className={`rounded-xl border p-2.5 ${
              resolution.pathway === "NCLEX_RN"
                ? "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/80"
                : "border-teal-200/80 bg-teal-50/60 dark:border-teal-900/60 dark:bg-teal-950/30"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide text-white ${
                  resolution.pathway === "NCLEX_RN" ? "bg-[#142B4A]" : "bg-teal-700"
                }`}
              >
                {showLabels ? pathwayMeta.shortLabel : pathwayMeta.shortLabel.replace("NCLEX-", "")}
              </span>
              {!isMobileDrawer && (
                <button
                  type="button"
                  onClick={toggleCollapsed}
                  aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                  title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
                >
                  {collapsed ? (
                    <ChevronRight className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronLeft className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
            </div>
            {showLabels && (
              <div className="mt-1.5">
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {pathwayMeta.fullLabel}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {pathwayMeta.frameworkLabel}
                </p>
              </div>
            )}
          </div>

          {/* Grouped Navigation */}
          <nav aria-label={`${pathwayMeta.shortLabel} sidebar navigation`} className="space-y-4">
            {navGroups.map((group) => (
              <div key={group.id} className="space-y-1">
                {showLabels && (
                  <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {group.label}
                  </p>
                )}
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = ICON_MAP[item.icon];
                    const active = isNavItemActive(
                      pathname,
                      item.href,
                      baseHref,
                      item.activeMatchPrefixes
                    );

                    if (item.action === "open-ai") {
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => {
                              ai?.openAi();
                              if (isMobileDrawer) setMobileOpen(false);
                            }}
                            title={!showLabels ? item.label : undefined}
                            className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition cursor-pointer ${
                              showLabels ? "justify-between" : "justify-center"
                            } bg-teal-50/80 text-teal-900 hover:bg-teal-100 dark:bg-teal-950/40 dark:text-teal-200 dark:hover:bg-teal-900/50`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <Icon className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                              {showLabels && <span className="truncate">{item.label}</span>}
                            </span>
                            {showLabels && item.badge && (
                              <span className="rounded-full bg-teal-700 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                {item.badge}
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    }

                    return (
                      <li key={item.id}>
                        <Link
                          href={item.href!}
                          aria-current={active ? "page" : undefined}
                          title={!showLabels ? item.label : undefined}
                          onClick={() => {
                            if (isMobileDrawer) setMobileOpen(false);
                          }}
                          className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                            showLabels ? "justify-between" : "justify-center"
                          } ${
                            active
                              ? "bg-[#142B4A] text-white shadow-xs dark:bg-teal-600"
                              : "text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon className="h-4 w-4 shrink-0" />
                            {showLabels && <span className="truncate">{item.label}</span>}
                          </span>
                          {showLabels && item.badge && (
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                                active
                                  ? "bg-white/20 text-white"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300"
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Persistent Collapsible Sidebar */}
      <aside
        aria-label="Learner dashboard sidebar"
        className={`hidden shrink-0 border-r border-border bg-card/70 transition-[width] duration-200 lg:sticky lg:top-14 lg:flex lg:h-[calc(100vh-3.5rem)] lg:flex-col lg:overflow-y-auto ${
          collapsed ? "w-[72px]" : "w-64"
        }`}
      >
        {renderNavBody(false)}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Learner dashboard navigation drawer"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Workspace Menu
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation drawer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderNavBody(true)}
          </aside>
        </div>
      )}
    </>
  );
}
