"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import { useFlexPageClasp } from "@/lib/contexts/panel/layout/utils/FlexPageClasp";
import { useLeftSidebar } from "@/lib/contexts/panel/layout/includes/sidebar/LeftSidebarContext";
import { useRelativeStrataPrograms } from "@/lib/hooks/nexus/strata/learning/programs/relative/useRelativeStrataPrograms";
import { useNominalStrataExams } from "@/lib/hooks/nexus/strata/assessment/learning/exams/nominal/useNominalStrataExams";
import { useDistinctStrataCourses } from "@/lib/hooks/nexus/strata/learning/courses/distinct/useDistinctStrataCourses";
import { useCurrentSystemUser } from "@/lib/hooks/users/account/current/useCurrentSystemUser";
import { APP_TITLE } from "@/lib/config/config";
import { VISTA_QUOTES } from "@/lib/constants/dashboards/nexus/vista/quotes";
import { useRelativeStrataAssessmentResults } from "@/lib/hooks/nexus/strata/assessment/results/relative/useRelativeStrataAssessmentResults";
import {
  useDiscreteDominionSubscriptionPackages,
  DiscreteSubscriptionPackage,
  UserSubscriptionPackage,
} from "@/lib/hooks/nexus/subscription/packages/dicreate/useDiscreteDominionSubscriptionPackages";
import {
  Sun,
  Sunset,
  Moon,
  PlayCircle,
  GraduationCap,
  CreditCard,
  LogIn,
  UserPlus,
  ArrowRight,
  Clock,
  BookMarked,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Sparkles,
  CheckCircle2,
  XCircle,
  BookOpen,
  Layers,
  ShieldCheck,
  Target,
} from "lucide-react";

import DiyExamCreationModal from "@/app/dashboards/shared/modal/diyExamCreation";
import DistinctSubjects from "@/app/dashboards/shared/section/DistinctSubjects";
import ImpelModal from "@/app/(web)/auth/modals/Impel";
import LoginModal from "@/app/(web)/auth/modals/Login";
import RegisterModal from "@/app/(web)/auth/modals/Register";

import type { NclexPathway } from "@/lib/auth/learnerAuthorization";
import { NCLEX_CONFIGS } from "@/lib/config/nclexProgramIdentity";
import {
  CLINICAL_PATHWAY_PROFILES,
  computeClientNeedsBreakdown,
  computeReadinessAssessment,
  buildPerformanceTrend,
  buildStudyRecommendations,
} from "@/lib/learner/clinicalPathway";
import { TrendChart } from "@/components/dashboards/learner/TrendChart";
import { ClientNeedsBreakdown } from "@/components/dashboards/learner/ClientNeedsBreakdown";

const funcTruncateHelper = (text: string | undefined, max = 60) => {
  if (!text) return "â€”";
  return text.length > max ? text.slice(0, max) + "â€¦" : text;
};

const getFlagUrl = (countryCode: string) => {
  if (!countryCode || countryCode.length !== 2) return "";
  return `https://flagcdn.com/${countryCode.toLowerCase()}.svg`;
};

const formatShortDate = (value?: string | null) => {
  if (!value) return "â€”";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "â€”";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
};

function CircularGauge({
  score,
  attempts,
  examsCovered,
  subjectsCovered,
  subjectBreakdown,
  progressHref,
}: {
  score: number | null;
  attempts: number;
  examsCovered: number;
  subjectsCovered: number;
  subjectBreakdown: { name: string; score: number; attempts: number }[];
  progressHref: string;
}) {
  const hasData = score !== null && attempts > 0;
  const clamped = hasData ? Math.max(0, Math.min(100, score)) : 0;
  const size = 96;
  const strokeWidth = 9;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const [isHovered, setIsHovered] = useState(false);
  const [panelPos, setPanelPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);

  const openPanel = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const panelWidth = 288;
    let left = rect.left + rect.width / 2 - panelWidth / 2;
    left = Math.max(12, Math.min(left, window.innerWidth - panelWidth - 12));
    setPanelPos({ top: rect.bottom + 10, left });
    setIsHovered(true);
  };

  const closePanel = () => setIsHovered(false);

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        ref={triggerRef}
        className="relative"
        onMouseEnter={openPanel}
        onMouseLeave={closePanel}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-white/25"
          />
          {hasData && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="url(#circularGaugeGradient)"
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
            />
          )}
          <defs>
            <linearGradient id="circularGaugeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0F766E" />
              <stop offset="100%" stopColor="#14b8a6" />
            </linearGradient>
          </defs>
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-sm font-black text-green-100">
            {hasData ? `${clamped}%` : "â€”"}
          </span>
          <span className="text-[8px] font-semibold uppercase text-white">
            {hasData ? "AVG" : "NO DATA"}
          </span>
        </div>
      </div>

      <Link
        href={progressHref}
        className="text-[10px] font-semibold opacity-80 hover:opacity-100 flex items-center gap-1 text-white transition-opacity"
      >
        View My Progress <ArrowRight className="w-2.5 h-2.5" />
      </Link>

      {isHovered && panelPos && typeof document !== "undefined" &&
        createPortal(
          <div
            onMouseEnter={openPanel}
            onMouseLeave={closePanel}
            style={{ top: panelPos.top, left: panelPos.left, width: 288 }}
            className="fixed z-[100] rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-gradient-to-r from-[#142B4A] to-[#0F766E] text-center text-white">
              <p className="text-[10px] font-bold uppercase tracking-wide opacity-80">
                Observed Pathway Average
              </p>
              <p className="text-2xl font-black">{hasData ? `${clamped}%` : "No attempts yet"}</p>
            </div>

            <div className="px-4 py-3 grid grid-cols-3 gap-2 border-b border-slate-100">
              <div className="flex flex-col items-center">
                <span className="text-sm font-black text-slate-800">{attempts}</span>
                <span className="text-[9px] font-semibold uppercase opacity-60 text-slate-500 text-center">Attempts</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-sm font-black text-slate-800">{examsCovered}</span>
                <span className="text-[9px] font-semibold uppercase opacity-60 text-slate-500 text-center">Exams</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-sm font-black text-slate-800">{subjectsCovered}</span>
                <span className="text-[9px] font-semibold uppercase opacity-60 text-slate-500 text-center">Subjects</span>
              </div>
            </div>

            {subjectBreakdown.length > 0 && (
              <div className="px-4 py-3 max-h-56 overflow-y-auto space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-1">
                  By Subject
                </p>
                {subjectBreakdown.map((s) => (
                  <div key={s.name} className="space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-700 truncate">{s.name}</span>
                      <span className="text-[11px] font-black text-slate-800 shrink-0">{s.score}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#142B4A] to-[#0F766E]"
                        style={{ width: `${Math.max(0, Math.min(100, s.score))}%` }}
                      />
                    </div>
                    <p className="text-[9px] text-slate-400">{s.attempts} attempt{s.attempts === 1 ? "" : "s"}</p>
                  </div>
                ))}
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}

function MySubscriptionBanner({
  pkg,
  sub,
  activeCount,
}: {
  pkg: DiscreteSubscriptionPackage;
  sub: UserSubscriptionPackage;
  activeCount: number;
}) {
  const isActive = sub.subscriptionStatus === "Active";
  const isPaid = sub.subscriptionHasPaid === "Yes";
  const isFullyVerified = isActive && isPaid;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-emerald-500 bg-gradient-to-br from-emerald-700 via-slate-950 to-teal-700 backdrop-blur-md px-4 py-3 shadow-[0_0_24px_-6px_rgba(16,185,129,0.5)]">
      <div className="pointer-events-none absolute -inset-px rounded-2xl ring-1 ring-emerald-300/30" />
      <div className="flex items-center gap-3">
        <div className="relative shrink-0">
          <div
            className={`flex items-center justify-center w-14 h-14 rounded-full ring-2 ${
              isActive ? "bg-emerald-900 ring-emerald-300" : "ring-blue-100"
            }`}
          >
            {isActive ? (
              <CheckCircle2 className="w-9 h-9 text-emerald-300" strokeWidth={1.75} />
            ) : (
              <XCircle className="w-9 h-9 text-red-400" strokeWidth={1.75} />
            )}
          </div>
          {isFullyVerified && (
            <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
              <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping" />
              <span className="relative inline-flex h-3 w-3 rounded-full ring-2 ring-white bg-emerald-500" />
            </span>
          )}
        </div>

        <div className="min-w-0">
          <p className="text-sm font-normal text-white leading-tight">
            <span className="font-black">{activeCount}</span> Active Subscription
            {activeCount === 1 ? "" : "s"}
          </p>
          <p className="text-xs font-semibold text-emerald-200 truncate">{pkg.name}</p>
          <div className="flex items-center gap-1.5 flex-wrap mt-1">
            <span
              className={`inline-flex items-center gap-1 text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${
                isActive ? "bg-emerald-400 text-slate-950" : "bg-red-500 text-white"
              }`}
            >
              Status: {sub.subscriptionStatus ?? "â€”"}
            </span>
            <span
              className={`inline-flex items-center gap-1 text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${
                isPaid ? "bg-emerald-400 text-slate-950" : "bg-red-500 text-white"
              }`}
            >
              Paid: {sub.subscriptionHasPaid ?? "â€”"}
            </span>
          </div>
          <p className="text-[10px] text-white/80 mt-1">
            Valid <strong className="text-white">{formatShortDate(sub.validFrom)}</strong> to{" "}
            <strong className="text-white">{formatShortDate(sub.validUntil)}</strong>
          </p>
        </div>
      </div>
    </div>
  );
}

type CourseNode = { guid: string; name: string; description: string; subjects: number; order: number };

const COURSE_EMOJIS = ["â¤ï¸", "ðŸ‘¶", "ðŸ’Š", "ðŸ§ ", "ðŸ©º", "ðŸ¦´", "ðŸ«€", "ðŸ§¬"];
const COURSE_TINTS = [
  "bg-pink-100 border-pink-400",
  "bg-emerald-100 border-emerald-400",
  "bg-sky-100 border-sky-400",
  "bg-orange-100 border-orange-400",
];
const COURSE_BTNS = ["bg-pink-400", "bg-emerald-400", "bg-sky-400", "bg-orange-400"];
const PILL_TINTS = [
  "bg-green-600",
  "bg-amber-900",
  "bg-[#142B4A]",
  "bg-[#0F766E]",
  "bg-teal-600",
  "bg-rose-900",
  "bg-[#115E59]",
  "bg-orange-900",
];

function CoursesCollector({
  programGuid,
  onLoaded,
}: {
  programGuid: string;
  onLoaded: (key: string, list: CourseNode[]) => void;
}) {
  const { filteredCourses } = useDistinctStrataCourses({
    parentIdentifier: programGuid,
    page: 1,
    perPage: 50,
    sortColumn: null,
    sortDirection: "asc",
  });

  useEffect(() => {
    const orderOf = (v: unknown) => {
      const n = parseInt(String(v ?? "").trim(), 10);
      return Number.isNaN(n) ? Number.MAX_SAFE_INTEGER : n;
    };
    const list = (filteredCourses ?? [])
      .map((c) => ({
        guid: String(c.guidId ?? c.id ?? ""),
        name: c.name ?? "Untitled Course",
        description: c.description ?? "",
        subjects: c.subjectsCount ?? 0,
        order: orderOf(c.order),
      }))
      .filter((c) => c.guid)
      .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, undefined, { numeric: true }));
    onLoaded(programGuid, list);
  }, [filteredCourses, programGuid, onLoaded]);

  return null;
}

export interface LearnerDashboardViewProps {
  pathway: NclexPathway;
}

export function LearnerDashboardView({ pathway }: LearnerDashboardViewProps) {
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];
  const config = NCLEX_CONFIGS[pathway];

  const TARGET_NAME = profile.displayName;
  const TARGET_PANEL = profile.dashboardSlug;
  const TARGET_SEGMENT = profile.pathway;
  const TARGET_BADGE = profile.displayName;
  const REPORTS_ROUTE = `/dashboards/${TARGET_PANEL}/vista/assessment/exams/reports/relative`;
  const PROGRESS_ROUTE = `/dashboards/${TARGET_PANEL}/vista/assessment/exams/progress/absolute`;
  const STUDY_HUB_ROUTE = `/dashboards/${TARGET_PANEL}/vista/study/hub`;
  const FLASHCARDS_ROUTE = `/dashboards/${TARGET_PANEL}/vista/study/flashcards`;

  const { leftWidth, rightWidth, navHeight } = useFlexPageClasp();
  const { toggle: toggleLeftSidebar } = useLeftSidebar();
  const { user, loading: isUserLoading } = useCurrentSystemUser();
  const firstName = user?.userName?.trim()?.split(" ")[0] || "";

  const [authModalStep, setAuthModalStep] = useState<"closed" | "impel" | "login" | "register">("closed");
  const [loginPrefill, setLoginPrefill] = useState<{ email: string; message: string } | undefined>(undefined);
  const [countryCode, setCountryCode] = useState<string>("");

  useEffect(() => {
    const browserLocale = navigator.language || "en-US";
    const code = browserLocale.split("-")[1]?.toUpperCase();
    if (code) setCountryCode(code);
  }, []);

  const countryFlagUrl = useMemo(() => getFlagUrl(countryCode), [countryCode]);

  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(interval);
  }, []);

  const { greeting } = useMemo(() => {
    const hour = now.getHours();
    if (hour < 12) return { greeting: "Good morning", GreetingIcon: Sun };
    if (hour < 18) return { greeting: "Good afternoon", GreetingIcon: Sunset };
    return { greeting: "Good evening", GreetingIcon: Moon };
  }, [now]);

  // Pathway-scoped exams (bound to authoritative pathway program/course GUID)
  const { filteredExams: pathwayExams } = useNominalStrataExams({
    parentIdentifier: config.primaryCourseGuidId,
    page: 1,
    perPage: 50,
    dynamicLearningStrataName: "course",
  });

  const activeExamMatch = useMemo(() => {
    for (const exam of pathwayExams) {
      const action = exam.examActions?.find((a) => a.status === "InProgress");
      if (action) return { exam, action };
    }
    return null;
  }, [pathwayExams]);

  const activeExam = activeExamMatch?.exam ?? null;

  const pendingOrIncompleteExams = useMemo(() => {
    const items: { exam: (typeof pathwayExams)[number]; status: string }[] = [];
    for (const exam of pathwayExams) {
      const action = exam.examActions?.find(
        (a) => a.status === "InProgress" || a.status === "Pending" || a.status === "NotStarted"
      );
      if (action?.status) items.push({ exam, status: action.status });
    }
    return items;
  }, [pathwayExams]);

  // Pathway-scoped assessment results (enforced server-side via BFF)
  const {
    filteredExamResults: allResults,
    isLoading: isResultsLoading,
    error: resultsError,
  } = useRelativeStrataAssessmentResults({
    page: 1,
    perPage: 100,
    sortColumn: null,
    sortDirection: "asc",
    pathway: TARGET_SEGMENT,
  });

  const totalExamsDone = useMemo(() => {
    const ids = new Set(
      allResults.map((r) => r.examGuidId ?? r.assessmentGuidId).filter(Boolean)
    );
    return ids.size;
  }, [allResults]);

  const totalSubjectsDone = useMemo(() => {
    const ids = new Set(allResults.map((r) => r.subjectGuidId).filter(Boolean));
    return ids.size;
  }, [allResults]);

  const overallAverageScore = useMemo<number | null>(() => {
    if (allResults.length === 0) return null;
    const valid = allResults.filter(
      (r) => typeof r.percentageScore === "number" && !Number.isNaN(r.percentageScore)
    );
    if (valid.length === 0) return null;
    return Math.round(
      valid.reduce((sum, r) => sum + (r.percentageScore ?? 0), 0) / valid.length
    );
  }, [allResults]);

  const { programs } = useRelativeStrataPrograms();
  const currentPrograms = useMemo(
    () => programs.filter((p) => p.segment === TARGET_SEGMENT),
    [programs, TARGET_SEGMENT]
  );

  const [coursesByProgram, setCoursesByProgram] = useState<Record<string, CourseNode[]>>({});
  const reportCourses = useCallback(
    (key: string, list: CourseNode[]) =>
      setCoursesByProgram((prev) =>
        JSON.stringify(prev[key]) === JSON.stringify(list) ? prev : { ...prev, [key]: list }
      ),
    []
  );
  const allCourses = currentPrograms.flatMap((p) => coursesByProgram[p.guidId] ?? []);
  const totalCourseSubjects = allCourses.reduce((a, c) => a + c.subjects, 0);

  const [diyOpen, setDiyOpen] = useState(false);
  const [diyCourse, setDiyCourse] = useState<string | null>(null);
  const [weakOpen, setWeakOpen] = useState(false);
  const [activeCourseGuid, setActiveCourseGuid] = useState<string | null>(null);
  const [catOpen, setCatOpen] = useState(false);

  const openDiy = (courseGuid: string | null = null) => {
    setDiyCourse(courseGuid);
    setDiyOpen(true);
  };

  // Active subscriptions strictly filtered to the current NCLEX pathway
  const { filteredSubscriptionPackages: mySubscriptionPackages } =
    useDiscreteDominionSubscriptionPackages({
      page: 1,
      perPage: 100,
      sortColumn: null,
      sortDirection: "asc",
    });

  const pathwayProgramGuidIds = useMemo(() => {
    const set = new Set(currentPrograms.map((p) => p.guidId));
    set.add(config.guidId);
    return set;
  }, [currentPrograms, config.guidId]);

  const myActiveSubscription = useMemo(() => {
    type MatchedSub = { pkg: DiscreteSubscriptionPackage; sub: UserSubscriptionPackage };
    const mine: MatchedSub[] = [];

    type PackageWithCluster = DiscreteSubscriptionPackage & {
      terminalClusterTableName?: string;
      terminalClusterGuidId?: string;
    };

    mySubscriptionPackages.forEach((pkg) => {
      const pkgWithCluster = pkg as PackageWithCluster;
      const matchesPathway =
        pkgWithCluster.terminalClusterTableName === "strata_programs" &&
        !!pkgWithCluster.terminalClusterGuidId &&
        pathwayProgramGuidIds.has(pkgWithCluster.terminalClusterGuidId);

      if (!matchesPathway) return;

      pkg.userSubscriptions?.forEach((sub) => {
        mine.push({ pkg, sub });
      });
    });

    if (mine.length === 0) return null;

    const activeOnes = mine.filter((m) => m.sub.subscriptionStatus === "Active");
    const activeCount = activeOnes.length;

    const best =
      activeOnes[0] ??
      mine.sort((a, b) => {
        const aDate = a.sub.createdAt ? new Date(a.sub.createdAt).getTime() : 0;
        const bDate = b.sub.createdAt ? new Date(b.sub.createdAt).getTime() : 0;
        return bDate - aDate;
      })[0];

    return { pkg: best.pkg, sub: best.sub, activeCount };
  }, [mySubscriptionPackages, pathwayProgramGuidIds]);

  const subjectBreakdown = useMemo(() => {
    const map = new Map<string, { name: string; total: number; count: number }>();
    allResults.forEach((r) => {
      if (!r.subjectGuidId || !r.subjectName) return;
      const entry = map.get(r.subjectGuidId) ?? { name: r.subjectName, total: 0, count: 0 };
      entry.total += r.percentageScore ?? 0;
      entry.count += 1;
      map.set(r.subjectGuidId, entry);
    });
    return Array.from(map.values())
      .map((e) => ({ name: e.name, score: Math.round(e.total / e.count), attempts: e.count }))
      .sort((a, b) => b.score - a.score);
  }, [allResults]);

  // Clinically differentiated derived analytics (never fabricated)
  const clientNeedsBreakdown = useMemo(
    () => computeClientNeedsBreakdown(pathway, allResults),
    [pathway, allResults]
  );

  const readiness = useMemo(
    () => computeReadinessAssessment(pathway, allResults),
    [pathway, allResults]
  );

  const trendData = useMemo(() => buildPerformanceTrend(allResults), [allResults]);

  const recommendations = useMemo(
    () => buildStudyRecommendations(subjectBreakdown),
    [subjectBreakdown]
  );

  const performanceInsight = useMemo(() => {
    if (allResults.length === 0) return null;

    const getResultDate = (r: (typeof allResults)[number]) =>
      r.attemptedAt ?? r.createdAt ?? null;

    const currentDate = new Date();
    const startOfThisMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const startOfLastMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);

    const thisMonthResults: typeof allResults = [];
    const lastMonthResults: typeof allResults = [];
    let hasDates = false;

    allResults.forEach((r) => {
      const raw = getResultDate(r);
      if (!raw) return;
      const d = new Date(raw);
      if (Number.isNaN(d.getTime())) return;
      hasDates = true;
      if (d >= startOfThisMonth) thisMonthResults.push(r);
      else if (d >= startOfLastMonth && d < startOfThisMonth) lastMonthResults.push(r);
    });

    const avg = (arr: typeof allResults) =>
      arr.length === 0
        ? null
        : arr.reduce((s, r) => s + (r.percentageScore ?? 0), 0) / arr.length;

    const weakestSubject =
      subjectBreakdown.length > 0 ? subjectBreakdown[subjectBreakdown.length - 1] : null;

    if (hasDates) {
      const thisAvg = avg(thisMonthResults);
      const lastAvg = avg(lastMonthResults);

      if (thisAvg != null && lastAvg != null) {
        const delta = Math.round(thisAvg - lastAvg);
        if (delta > 0) {
          return {
            trend: "up" as const,
            headline: "Your performance is improving",
            detail: `You are ${delta}% above last month.${weakestSubject ? ` Keep building consistency in ${weakestSubject.name}.` : ""}`,
          };
        }
        if (delta < 0) {
          return {
            trend: "down" as const,
            headline: "Your performance dipped recently",
            detail: `You are ${Math.abs(delta)}% below last month.${weakestSubject ? ` Focus extra review on ${weakestSubject.name}.` : ""}`,
          };
        }
        return {
          trend: "steady" as const,
          headline: "Holding steady",
          detail: weakestSubject
            ? `Keep building consistency in ${weakestSubject.name}.`
            : "Continue practicing to raise your observed average.",
        };
      }
    }

    return {
      trend: "steady" as const,
      headline: "Keep the streak going",
      detail: weakestSubject
        ? `Keep building consistency in ${weakestSubject.name}.`
        : `Complete more ${TARGET_NAME} exams to unlock monthly trend comparisons.`,
    };
  }, [allResults, subjectBreakdown, TARGET_NAME]);

  const randomQuote = useMemo(() => {
    return VISTA_QUOTES[pathway === "NCLEX_RN" ? 0 : 1 % VISTA_QUOTES.length] ?? VISTA_QUOTES[0];
  }, [pathway]);

  return (
    <div
      className="pt-16 transition-all duration-300 ease-in-out overflow-x-hidden"
      style={{
        marginLeft: leftWidth,
        marginRight: rightWidth,
        minHeight: `calc(100vh - ${navHeight}px)`,
        backgroundColor: "var(--content-bg)",
        color: "var(--content-text)",
      }}
      data-pathway={TARGET_SEGMENT}
    >
      <div className="p-3 md:p-4 space-y-5 w-full max-w-[100rem] mx-auto">
        {/* Hero / Pathway-Aware Greeting */}
        <div
          className={`relative overflow-hidden rounded-2xl border border-white/20 bg-gradient-to-br ${profile.accentGradient} backdrop-blur-xl px-5 py-4 md:px-7 md:py-5 text-white shadow-md`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <CircularGauge
                score={overallAverageScore}
                attempts={allResults.length}
                examsCovered={totalExamsDone}
                subjectsCovered={totalSubjectsDone}
                subjectBreakdown={subjectBreakdown}
                progressHref={PROGRESS_ROUTE}
              />

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${profile.badgeClasses}`}>
                    <ShieldCheck className="w-3 h-3" />
                    {profile.displayName} Â· {profile.shortLabel}
                  </span>
                  <span className="text-xs font-semibold text-white/80">
                    {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                  {countryFlagUrl && (
                    <Image
                      src={countryFlagUrl}
                      alt={countryCode}
                      title="Your region"
                      width={24}
                      height={16}
                      unoptimized
                      className="w-5 h-3.5 rounded-sm shadow-sm object-cover shrink-0"
                    />
                  )}
                </div>

                <h1 className="text-lg md:text-2xl font-bold text-white truncate">
                  {!isUserLoading && firstName
                    ? `Welcome back, ${firstName}`
                    : `${greeting}!`}
                </h1>

                <p className="text-xs md:text-sm text-white/85 mt-0.5">
                  {APP_TITLE} {TARGET_NAME} Learner Platform â€” {profile.licensureTitle}
                </p>
                <p className="hidden md:block text-[11px] text-white/75 mt-0.5 max-w-2xl">
                  {profile.scopeSummary}
                </p>

                {performanceInsight ? (
                  <div
                    className={`hidden md:flex mt-2 max-w-xl items-start gap-2 rounded-lg border px-3 py-1.5 text-[11px] md:text-xs ${
                      performanceInsight.trend === "up"
                        ? "border-emerald-300/40 bg-emerald-950/40 text-emerald-100"
                        : performanceInsight.trend === "down"
                          ? "border-amber-300/40 bg-amber-950/40 text-amber-100"
                          : "border-white/25 bg-white/10 text-white"
                    }`}
                  >
                    {performanceInsight.trend === "up" && <TrendingUp className="w-3.5 h-3.5 mt-0.5 shrink-0" />}
                    {performanceInsight.trend === "down" && <TrendingDown className="w-3.5 h-3.5 mt-0.5 shrink-0" />}
                    {performanceInsight.trend === "steady" && <Sparkles className="w-3.5 h-3.5 mt-0.5 shrink-0" />}
                    <p>
                      <span className="font-semibold">{performanceInsight.headline}</span>{" "}
                      <span className="opacity-90">{performanceInsight.detail}</span>
                    </p>
                  </div>
                ) : (
                  <div className="hidden md:flex mt-2 max-w-xl items-center justify-between gap-2 rounded-lg border border-white/25 bg-white/15 px-3 py-1.5 text-[11px] md:text-xs text-white">
                    <span>No {TARGET_NAME} exams taken yet â€” start a practice test to track readiness.</span>
                    <Link href={`/pages/exams/${TARGET_PANEL}`} className="font-bold underline shrink-0">
                      Explore Exams
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons & Subscription Status */}
            <div className="flex flex-col gap-3 shrink-0 w-full lg:w-auto">
              {myActiveSubscription ? (
                <MySubscriptionBanner
                  pkg={myActiveSubscription.pkg}
                  sub={myActiveSubscription.sub}
                  activeCount={myActiveSubscription.activeCount}
                />
              ) : (
                <Link
                  href={`/dashboards/${TARGET_PANEL}/vista/subscriptions/items`}
                  className="group inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs md:text-sm bg-gradient-to-r from-amber-700 via-orange-700 to-yellow-700 text-white shadow-lg hover:shadow-xl transition-all"
                >
                  <CreditCard className="w-4 h-4" />
                  No Active {TARGET_NAME} Plan
                  <ArrowRight className="w-3.5 h-3.5 opacity-80 group-hover:translate-x-1 transition-transform" />
                </Link>
              )}

              <button
                type="button"
                onClick={toggleLeftSidebar}
                className="md:hidden w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm text-white bg-[#142B4A] shadow-lg"
              >
                Open Navigation <ArrowRight className="w-4 h-4" />
              </button>

              <div className="hidden md:flex flex-wrap items-center gap-2">
                <Link
                  href={`/dashboards/${TARGET_PANEL}/vista/subscriptions/items`}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold text-xs bg-white text-slate-900 shadow hover:bg-slate-100 transition"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  Plans &amp; Packages
                </Link>
                <Link
                  href={`/dashboards/${TARGET_PANEL}/vista/subscriptions/packages`}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold text-xs border border-white/30 bg-white/10 text-white hover:bg-white/20 transition"
                >
                  <BookMarked className="w-3.5 h-3.5" />
                  My Subscriptions
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Continue Exam â€” only shows if an exam in this pathway is InProgress */}
        {activeExam && (
          <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-cyan-500/10 px-5 py-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-emerald-500/20 shrink-0">
                  <PlayCircle className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-600">
                    {TARGET_NAME} Exam In Progress
                  </p>
                  <h2 className="text-sm font-bold text-[var(--text-color)] truncate">
                    {activeExam.title || activeExam.name}
                  </h2>
                  <div className="flex items-center gap-1.5 text-[11px] opacity-70 text-[var(--text-color)]">
                    <Clock className="w-3 h-3" />
                    {activeExamMatch?.action.residualDuration != null
                      ? `${Math.round(activeExamMatch.action.residualDuration)} min remaining`
                      : "In progress"}
                  </div>
                </div>
              </div>
              <Link
                href={`/web/${TARGET_PANEL}/vista/exam/generic?mode=Exam&identifier=${activeExam.guidId ?? activeExam.id}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl font-bold text-xs md:text-sm bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md hover:opacity-95 transition shrink-0"
              >
                Continue Exam <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}

        {/* Quick Auth Actions â€” hidden once logged in */}
        {!isUserLoading && !user && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setAuthModalStep("login")}
              className="group rounded-xl border border-[var(--text-color)]/20 bg-gradient-to-br from-[#142B4A]/10 to-[#0F766E]/10 px-4 py-3 flex items-center justify-between hover:border-[var(--text-color)]/50 transition text-left"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                  <LogIn className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <p className="font-bold text-sm text-[var(--text-color)]">Log In to Your Account</p>
                  <p className="text-[11px] opacity-70 text-[var(--text-color)]">
                    Access your {TARGET_NAME} results, Study Hub, and custom practice tests.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 opacity-50 group-hover:opacity-100" />
            </button>

            <button
              type="button"
              onClick={() => setAuthModalStep("register")}
              className="group rounded-xl border border-[var(--text-color)]/20 bg-gradient-to-br from-teal-500/10 to-emerald-500/10 px-4 py-3 flex items-center justify-between hover:border-[var(--text-color)]/50 transition text-left"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-teal-500/20 flex items-center justify-center">
                  <UserPlus className="w-4 h-4 text-teal-600" />
                </div>
                <div>
                  <p className="font-bold text-sm text-[var(--text-color)]">Create Free Account</p>
                  <p className="text-[11px] opacity-70 text-[var(--text-color)]">
                    Track your {TARGET_NAME} Client-Needs progress and study guides.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 opacity-50 group-hover:opacity-100" />
            </button>
          </div>
        )}

        {currentPrograms.map((p) => (
          <CoursesCollector key={p.guidId} programGuid={p.guidId} onLoaded={reportCourses} />
        ))}

        {/* Quick Actions & Learning Launchers (Full RN/PN Parity) */}
        <section aria-label="Learning Launchers" className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <button
            type="button"
            onClick={() => openDiy(null)}
            className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left text-slate-900 shadow-sm hover:-translate-y-0.5 hover:border-[#0F766E] transition"
          >
            <span className="text-xl" aria-hidden="true">ðŸ“</span>
            <h3 className="mt-1 text-xs md:text-sm font-extrabold">DIY Custom Test</h3>
            <p className="text-[11px] text-slate-500">Build a {TARGET_NAME} practice test.</p>
            <span className="mt-2 block rounded-lg bg-[#142B4A] py-1.5 text-center text-[11px] font-bold text-white">
              Launch Builder
            </span>
          </button>

          <Link
            href={`/dashboards/${TARGET_PANEL}/vista/assessment/exams/distinct/overview?identifier=${config.assessmentGuidId}`}
            className="rounded-2xl border border-blue-200 bg-white p-3.5 text-left text-slate-900 shadow-sm hover:-translate-y-0.5 hover:border-blue-400 transition"
          >
            <span className="text-xl" aria-hidden="true">ðŸ“‹</span>
            <h3 className="mt-1 text-xs md:text-sm font-extrabold">Practice Exams</h3>
            <p className="text-[11px] text-slate-500">Standard {TARGET_NAME} exams.</p>
            <span className="mt-2 block rounded-lg bg-blue-600 py-1.5 text-center text-[11px] font-bold text-white">
              Browse Exams
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setCatOpen(true)}
            className="relative rounded-2xl border border-teal-200 bg-white p-3.5 text-left text-slate-900 shadow-sm hover:-translate-y-0.5 hover:border-[#0F766E] transition"
          >
            <span className="absolute right-2 top-2 rounded-full bg-[#0F766E] px-2 py-0.5 text-[9px] font-extrabold text-white">
              Pending Backend
            </span>
            <span className="text-xl" aria-hidden="true">ðŸŽ¯</span>
            <h3 className="mt-1 text-xs md:text-sm font-extrabold">CAT Simulation</h3>
            <p className="text-[11px] text-slate-500">Adaptive {TARGET_NAME} engine.</p>
            <span className="mt-2 block rounded-lg bg-teal-100 py-1.5 text-center text-[11px] font-bold text-[#142B4A]">
              View Status
            </span>
          </button>

          <button
            type="button"
            onClick={() => setWeakOpen(true)}
            className="rounded-2xl border border-amber-200 bg-white p-3.5 text-left text-slate-900 shadow-sm hover:-translate-y-0.5 hover:border-amber-400 transition"
          >
            <span className="text-xl" aria-hidden="true">âš ï¸</span>
            <h3 className="mt-1 text-xs md:text-sm font-extrabold">Weak Areas</h3>
            <p className="text-[11px] text-slate-500">Target lowest-scoring topics.</p>
            <span className="mt-2 block rounded-lg bg-amber-500 py-1.5 text-center text-[11px] font-bold text-white">
              Review Now
            </span>
          </button>

          <Link
            href={STUDY_HUB_ROUTE}
            className="rounded-2xl border border-teal-200 bg-white p-3.5 text-left text-slate-900 shadow-sm hover:-translate-y-0.5 hover:border-teal-400 transition"
          >
            <BookOpen className="w-5 h-5 text-teal-600" />
            <h3 className="mt-1.5 text-xs md:text-sm font-extrabold">Study Hub</h3>
            <p className="text-[11px] text-slate-500">Clinical guides &amp; documents.</p>
            <span className="mt-2 block rounded-lg bg-teal-600 py-1.5 text-center text-[11px] font-bold text-white">
              Open Hub
            </span>
          </Link>

          <Link
            href={FLASHCARDS_ROUTE}
            className="rounded-2xl border border-emerald-200 bg-white p-3.5 text-left text-slate-900 shadow-sm hover:-translate-y-0.5 hover:border-emerald-400 transition"
          >
            <Layers className="w-5 h-5 text-emerald-600" />
            <h3 className="mt-1.5 text-xs md:text-sm font-extrabold">SM-2 Flashcards</h3>
            <p className="text-[11px] text-slate-500">Active-recall review decks.</p>
            <span className="mt-2 block rounded-lg bg-emerald-600 py-1.5 text-center text-[11px] font-bold text-white">
              Study Cards
            </span>
          </Link>
        </section>

        {/* Pathway Clinical Framework Strip (RN 6-step NCJMM vs PN 4-step Safe Practice Cycle) */}
        <section
          aria-label={profile.frameworkName}
          className="rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm md:text-base font-extrabold text-slate-900">
                {profile.frameworkName}
              </h2>
              <p className="text-[11px] text-slate-500">
                Clinical reasoning roadmap tailored specifically to {profile.displayName} ({profile.licensureTitle}).
              </p>
            </div>
            <Link
              href={STUDY_HUB_ROUTE}
              className="text-xs font-bold text-teal-700 hover:underline flex items-center gap-1"
            >
              Open Study Guides <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div
            className={`grid grid-cols-1 gap-2.5 sm:grid-cols-2 ${
              profile.judgmentSteps.length === 6 ? "lg:grid-cols-6" : "lg:grid-cols-4"
            }`}
          >
            {profile.judgmentSteps.map((step) => (
              <div
                key={step.step}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[10px] font-black text-white">
                  {step.step}
                </span>
                <h3 className="mt-1.5 text-xs font-extrabold text-slate-900">{step.title}</h3>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-600">{step.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Readiness, Performance Trend & Recommended Next Steps */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Performance Trend Chart */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-4 md:p-5 text-slate-900 shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm md:text-base font-extrabold text-slate-900">
                  {TARGET_NAME} Performance Trend
                </h2>
                <p className="text-[11px] text-slate-500">
                  Chronological scores from your completed {TARGET_NAME} assessments.
                </p>
              </div>
              <Link
                href={PROGRESS_ROUTE}
                className="text-xs font-bold text-[#0F766E] hover:underline flex items-center gap-1"
              >
                Full Analytics <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {isResultsLoading ? (
              <div className="flex h-[240px] items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-500">
                Loading {TARGET_NAME} analyticsâ€¦
              </div>
            ) : resultsError && !user ? (
              <div className="flex h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 text-center">
                <p className="text-sm font-bold text-slate-700">Sign in to view your performance trend</p>
                <p className="mt-1 text-xs text-slate-500">
                  Analytics are protected and scoped to your authenticated learner session.
                </p>
              </div>
            ) : (
              <TrendChart
                data={trendData}
                pathwayLabel={TARGET_NAME}
                accentColor={pathway === "NCLEX_RN" ? "#2563eb" : "#0d9488"}
              />
            )}
          </div>

          {/* Readiness & Recommended Next Steps */}
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-teal-600" />
                  Readiness Indicator
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    readiness.status === "high_readiness"
                      ? "bg-emerald-100 text-emerald-800"
                      : readiness.status === "borderline"
                        ? "bg-amber-100 text-amber-800"
                        : readiness.status === "building"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {readiness.label}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                  <p className="text-lg font-black text-slate-900">
                    {readiness.averageScore !== null ? `${readiness.averageScore}%` : "â€”"}
                  </p>
                  <p className="text-[10px] font-semibold uppercase text-slate-500">Observed Avg</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                  <p className="text-lg font-black text-slate-900">
                    {readiness.passRate !== null ? `${readiness.passRate}%` : "â€”"}
                  </p>
                  <p className="text-[10px] font-semibold uppercase text-slate-500">Pass Rate</p>
                </div>
              </div>

              <p className="mt-2.5 text-[11px] leading-relaxed text-slate-600">
                {readiness.basisNote}
              </p>
            </div>

            <div className="flex-1 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm">
              <h2 className="text-sm font-extrabold text-slate-900">Recommended Next Steps</h2>
              {recommendations.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">
                  No weak-area recommendations yet. Complete {TARGET_NAME} practice exams to generate evidence-based next steps.
                </p>
              ) : (
                <ul className="mt-2.5 space-y-2">
                  {recommendations.map((rec) => (
                    <li
                      key={rec.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-900 truncate">
                          {rec.title}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            rec.priority === "high"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {rec.score}%
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600">{rec.reason}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* Clinically Differentiated Client-Needs Breakdown */}
        <ClientNeedsBreakdown
          pathwayLabel={TARGET_NAME}
          items={clientNeedsBreakdown}
          onPracticeWeakArea={() => openDiy(null)}
        />

        {/* Your Courses */}
        <section>
          <div className="mb-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-[var(--text-color)] opacity-70" />
              <h2 className="text-base md:text-lg font-bold text-[var(--text-color)]">
                Your {TARGET_NAME} Courses
              </h2>
            </div>
            <span className="text-xs font-semibold text-[var(--text-color)] opacity-60">
              {allCourses.length} course{allCourses.length === 1 ? "" : "s"}
            </span>
          </div>

          {allCourses.length === 0 ? (
            <p className="py-6 text-center text-sm text-[var(--text-color)] opacity-60">
              No active {TARGET_NAME} courses loaded yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {allCourses.map((c, i) => (
                <div
                  key={c.guid}
                  className={`flex flex-col rounded-2xl border p-3 text-slate-900 shadow ${COURSE_TINTS[i % 4]}`}
                >
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-lg shadow">
                      {COURSE_EMOJIS[i % COURSE_EMOJIS.length]}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-extrabold">{c.name}</h3>
                      <small className="text-[10px] text-slate-500">{c.subjects} Subjects</small>
                    </div>
                  </div>

                  <p className="my-2 line-clamp-2 text-[11px] text-slate-600">
                    {funcTruncateHelper(c.description, 90)}
                  </p>

                  <div className="mt-auto flex gap-2">
                    <Link
                      href={`/dashboards/${TARGET_PANEL}/vista/learning/subjects/distinct/overview?identifier=${c.guid}`}
                      className={`flex-1 rounded-lg py-1.5 text-center text-[11px] font-extrabold ${COURSE_BTNS[i % 4]}`}
                    >
                      Continue Studying
                    </Link>
                    <button
                      type="button"
                      onClick={() => openDiy(c.guid)}
                      className="flex-1 rounded-lg bg-gradient-to-r from-[#142B4A] to-[#0F766E] py-1.5 text-[11px] font-extrabold text-white"
                    >
                      Custom Test
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Focus Areas + Recent Activity & Reports */}
        <section className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm">
            <h2 className="text-sm font-extrabold">
              Focus Areas{" "}
              <span className="block text-[11px] font-medium text-slate-500">
                Lowest-scoring {TARGET_NAME} subjects
              </span>
            </h2>
            {subjectBreakdown.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">
                Complete {TARGET_NAME} exams to identify focus areas.
              </p>
            ) : (
              [...subjectBreakdown]
                .reverse()
                .slice(0, 4)
                .map((s) => (
                  <div key={s.name} className="my-2.5 grid grid-cols-[1fr_80px_36px] items-center gap-2">
                    <p className="truncate text-xs font-bold">{s.name}</p>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-pink-500 to-amber-500"
                        style={{ width: `${s.score}%` }}
                      />
                    </div>
                    <strong className="text-right text-xs">{s.score}%</strong>
                  </div>
                ))
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-slate-600" />
                <h2 className="text-sm font-extrabold">Reports &amp; Recent Activity</h2>
              </div>
              <Link
                href={REPORTS_ROUTE}
                className="text-xs font-bold text-[#0F766E] hover:underline flex items-center gap-1"
              >
                All Reports <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-slate-50 py-2.5">
                <span className="text-lg font-black text-slate-900">{totalExamsDone}</span>
                <span className="text-[9px] font-semibold uppercase text-slate-500">Exams Done</span>
              </div>
              <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-slate-50 py-2.5">
                <span className="text-lg font-black text-slate-900">{totalSubjectsDone}</span>
                <span className="text-[9px] font-semibold uppercase text-slate-500">Subjects</span>
              </div>
              <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-slate-50 py-2.5">
                <span className="text-lg font-black text-slate-900">{pendingOrIncompleteExams.length}</span>
                <span className="text-[9px] font-semibold uppercase text-slate-500">In Progress</span>
              </div>
            </div>

            {allResults.length > 0 && (
              <div className="mt-3 space-y-1.5">
                {allResults.slice(0, 3).map((r) => (
                  <div
                    key={r.guidId ?? r.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-1.5 text-xs"
                  >
                    <span className="font-semibold text-slate-800 truncate">
                      {r.title ?? r.assessmentName ?? "Practice Exam"}
                    </span>
                    <span className="shrink-0 font-black text-slate-900">
                      {typeof r.percentageScore === "number" ? `${Math.round(r.percentageScore)}%` : "â€”"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Study By Course Selector + DistinctSubjects (Full RN & PN Parity) */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B1220] via-[#142B4A] to-[#0F766E] px-5 py-4 text-white shadow">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <div className="flex-1 text-center text-base font-black">
              <GraduationCap className="mr-1 inline h-4 w-4 text-teal-300" />
              {TARGET_BADGE} â€” <span className="text-teal-300">Study By Course</span>
            </div>
            <button
              type="button"
              onClick={() => openDiy(null)}
              className="shrink-0 rounded-full bg-gradient-to-r from-[#0F766E] to-[#142B4A] px-4 py-1.5 text-xs font-extrabold shadow"
            >
              + Create Custom Test
            </button>
          </div>

          <p className="mb-3 text-center text-[11px] opacity-70">
            Select a {TARGET_NAME} course to filter its subjects below.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {allCourses.length === 0 && (
              <span className="text-xs italic opacity-60">No courses available.</span>
            )}
            {allCourses.map((c, i) => {
              const isActive = activeCourseGuid === c.guid;
              return (
                <button
                  key={c.guid}
                  type="button"
                  onClick={() => setActiveCourseGuid(isActive ? null : c.guid)}
                  aria-pressed={isActive}
                  title={`${c.subjects} subjects`}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold text-white transition hover:-translate-y-0.5 hover:brightness-110 ${PILL_TINTS[i % PILL_TINTS.length]} ${
                    isActive
                      ? "ring-2 ring-white ring-offset-2 ring-offset-[#142B4A]"
                      : activeCourseGuid
                        ? "opacity-50"
                        : ""
                  }`}
                >
                  ðŸ”– {c.name} <span className="text-[10px] opacity-70">({c.subjects})</span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-5 border-t border-white/10 pt-3 text-xs font-bold text-white/75">
            <span><strong className="text-teal-300">{allCourses.length}</strong> Courses</span>
            <span><strong className="text-teal-300">{totalCourseSubjects}</strong> Subjects</span>
            <span><strong className="text-teal-300">{totalExamsDone}</strong> Exams Done</span>
          </div>
        </section>

        <DistinctSubjects
          courses={allCourses.map((c) => ({ guid: c.guid, name: c.name }))}
          selectedCourseGuid={activeCourseGuid}
          targetPanel={TARGET_PANEL}
          targetName={TARGET_NAME}
          targetSegment={TARGET_SEGMENT}
        />

        {/* Motivational Quote */}
        <div className="w-full flex justify-center items-center py-1">
          <div className="max-w-5xl w-full text-center px-5 py-3 rounded-xl border bg-gradient-to-r from-[#142B4A]/10 via-[#0F766E]/10 to-slate-200/20 shadow-sm">
            <div className="flex flex-col md:flex-row justify-center items-center gap-2 text-xs md:text-sm">
              <span className="font-bold tracking-wide text-[var(--text-color)]">
                {randomQuote.quoteTitle}
              </span>
              <span className="opacity-70 text-[var(--text-color)]">
                â€” {randomQuote.quoteDescription}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* DIY Custom Test Modal (RN & PN Parity) */}
      <DiyExamCreationModal
        isOpen={diyOpen}
        onClose={() => setDiyOpen(false)}
        programs={currentPrograms}
        targetName={TARGET_NAME}
        targetPanel={TARGET_PANEL}
        targetSegment={TARGET_SEGMENT}
        initialCourseGuid={diyCourse}
      />

      {/* Weak Subjects Modal */}
      {weakOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 p-4"
          onClick={() => setWeakOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`${TARGET_NAME} Weak Subjects`}
        >
          <div
            className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-base font-black text-red-700">
                  {TARGET_NAME} Weak Subjects
                </h2>
                <p className="text-[11px] text-slate-500">
                  Derived from your completed {TARGET_NAME} assessments
                </p>
              </div>
              <button
                type="button"
                aria-label="Close weak subjects dialog"
                onClick={() => setWeakOpen(false)}
                className="text-2xl leading-none text-slate-500 hover:text-slate-800"
              >
                Ã—
              </button>
            </div>

            {subjectBreakdown.length === 0 ? (
              <div className="py-8 text-center">
                <p className="mb-3 text-sm font-semibold">No {TARGET_NAME} weak areas recorded yet</p>
                <button
                  type="button"
                  onClick={() => {
                    setWeakOpen(false);
                    openDiy(null);
                  }}
                  className="rounded-xl bg-gradient-to-r from-[#142B4A] to-[#0F766E] px-5 py-2 text-xs font-extrabold text-white"
                >
                  Create a Practice Test
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[...subjectBreakdown]
                  .reverse()
                  .slice(0, 6)
                  .map((s) => (
                    <div key={s.name} className="rounded-xl border border-red-200 bg-red-50 p-3">
                      <div className="truncate text-xs font-extrabold">{s.name}</div>
                      <div className="mb-1 flex justify-between text-[10px] text-slate-500">
                        <span>{s.attempts} attempt{s.attempts === 1 ? "" : "s"}</span>
                        <span className="font-bold text-red-700">{s.score}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-red-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-red-400 to-red-600"
                          style={{ width: `${s.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Honest CAT Status Modal (Does Not Simulate Unsupported CAT Engine) */}
      {catOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 p-4"
          onClick={() => setCatOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="CAT Simulation Status"
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 text-center text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-teal-100 text-2xl">
              ðŸŽ¯
            </div>
            <h2 className="mb-1 text-lg font-black">{TARGET_NAME} CAT Engine â€” Backend Pending</h2>
            <p className="mb-4 text-xs leading-relaxed text-slate-600">
              Computerized Adaptive Testing (IRT item selection &amp; logit passing standard) requires the hosted Castoline .NET CAT endpoint, which is not yet enabled. Use the supported DIY Custom Test builder or standard {TARGET_NAME} practice exams in the meantime.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setCatOpen(false);
                  openDiy(null);
                }}
                className="flex-1 rounded-xl bg-gradient-to-r from-[#142B4A] to-[#0F766E] py-2 text-xs font-extrabold text-white"
              >
                Create Custom Test
              </button>
              <button
                type="button"
                onClick={() => setCatOpen(false)}
                className="flex-1 rounded-xl bg-slate-100 py-2 text-xs font-extrabold text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ImpelModal
        isOpen={authModalStep === "impel"}
        onClose={() => setAuthModalStep("closed")}
        onChooseLogin={() => setAuthModalStep("login")}
        onChooseRegister={() => setAuthModalStep("register")}
      />

      <LoginModal
        isOpen={authModalStep === "login"}
        onClose={() => setAuthModalStep("closed")}
        onSwitchToRegister={() => setAuthModalStep("register")}
        initialEmail={loginPrefill?.email}
        initialMessage={loginPrefill?.message}
        redirectPath={`/dashboards/${TARGET_PANEL}`}
      />

      <RegisterModal
        isOpen={authModalStep === "register"}
        onClose={() => setAuthModalStep("closed")}
        onSwitchToLogin={(email, message) => {
          setLoginPrefill({ email, message });
          setAuthModalStep("login");
        }}
      />
    </div>
  );
}
