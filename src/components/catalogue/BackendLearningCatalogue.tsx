"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileQuestion,
  GraduationCap,
  Layers,
  RefreshCw,
  Search,
  Stethoscope,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useDistinctStrataExams } from "@/lib/hooks/nexus/strata/assessment/learning/exams/distinct/useDistinctStrataExams";
import { useDistinctStrataSubjects } from "@/lib/hooks/nexus/strata/learning/subjects/distinct/useDistinctStrataSubjects";
import { getFrontendDataService } from "@/lib/frontend-data/service";
import type { FrontendSubject } from "@/lib/frontend-data/types";

interface BackendLearningCatalogueProps {
  pathway: "NCLEX_RN" | "NCLEX_PN";
  dashboardName: "nclex-rn" | "nclex-pn";
  heading?: string;
  subheading?: string;
  eyebrow?: string;
  className?: string;
}

function SimulatedLearningCatalogue({
  pathway,
  dashboardName,
  heading,
  subheading,
  eyebrow,
  className = "",
}: BackendLearningCatalogueProps) {
  const [subjects, setSubjects] = React.useState<FrontendSubject[]>([]);
  const isRn = pathway === "NCLEX_RN";
  const base = `/dashboards/${dashboardName}`;

  React.useEffect(() => {
    getFrontendDataService()
      .listSubjects(pathway)
      .then(setSubjects)
      .catch(() => setSubjects([]));
  }, [pathway]);

  const assessmentCards = [
    {
      id: "cat",
      title: `${isRn ? "NCLEX-RN" : "NCLEX-PN"} Simulated CAT Practice`,
      summary: "Adaptive difficulty stepping with clinical exhibits, scratchpad, and full post-exam review (Development Mode simulation).",
      href: `${base}/vista/assessment/cat`,
    },
    {
      id: "rat",
      title: `${isRn ? "NCLEX-RN" : "NCLEX-PN"} Readiness Assessment (RAT)`,
      summary: "Assessment Mode with deferred rationales and 4-tier readiness classification (Very High, High, Borderline, Low).",
      href: `${base}/vista/assessment/rat`,
    },
    {
      id: "standalone",
      title: `${isRn ? "NCLEX-RN" : "NCLEX-PN"} StandAlone Practice`,
      summary: "Configurable Tutor Mode or Assessment Mode drills filtered by subject and Client Needs category.",
      href: `${base}/vista/assessment/standalone`,
    },
  ];

  return (
    <section
      data-testid={`${pathway.toLowerCase().replace("_", "-")}-backend-catalogue`}
      className={`py-16 sm:py-20 lg:py-24 bg-background ${className}`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-teal-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-300 border border-teal-300/30">
            {isRn ? <GraduationCap className="h-3.5 w-3.5" /> : <Stethoscope className="h-3.5 w-3.5" />}
            <span>{eyebrow || `${isRn ? "NCLEX-RN" : "NCLEX-PN"} Curriculum & Assessments (Dev Preview)`}</span>
          </div>
          <h2 className="font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {heading || `${isRn ? "NCLEX-RN" : "NCLEX-PN"} Practice Assessments & Clinical Subjects`}
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            {subheading ||
              "Explore pathway-specific assessment modes and structured nursing subjects in frontend development mode."}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {assessmentCards.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between rounded-2xl border-border">
              <CardHeader>
                <Badge variant="outline" className="w-fit text-xs">
                  {isRn ? "NCLEX-RN" : "NCLEX-PN"}
                </Badge>
                <CardTitle className="mt-2 text-lg">{item.title}</CardTitle>
                <CardDescription>{item.summary}</CardDescription>
              </CardHeader>
              <CardFooter>
                <Button asChild className="w-full rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white">
                  <Link href={item.href}>
                    Open Workspace <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        {subjects.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-foreground">
              {isRn ? "NCLEX-RN" : "NCLEX-PN"} Clinical Subjects ({subjects.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {subjects.map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-2xl border border-border bg-card p-5 space-y-2"
                >
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                    {sub.clientNeedCode}
                  </span>
                  <h4 className="font-semibold text-foreground">{sub.title}</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">{sub.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function BackendLearningCatalogue(props: BackendLearningCatalogueProps) {
  if (getFrontendDataService().isSimulated) {
    return <SimulatedLearningCatalogue {...props} />;
  }
  return <LiveBackendLearningCatalogue {...props} />;
}

function LiveBackendLearningCatalogue({
  pathway,
  dashboardName,
  heading,
  subheading,
  eyebrow,
  className = "",
}: BackendLearningCatalogueProps) {
  const [activeTab, setActiveTab] = React.useState<"exams" | "subjects">("exams");
  const isRn = pathway === "NCLEX_RN";

  const {
    filteredExams,
    examSearch,
    setExamSearch,
    isLoading: isExamsLoading,
    error: examsError,
    refetch: refetchExams,
  } = useDistinctStrataExams({
    parentIdentifier: pathway,
    perPage: 12,
  });

  const {
    filteredSubjects,
    subjectSearch,
    setSubjectSearch,
    isLoading: isSubjectsLoading,
    error: subjectsError,
    refetch: refetchSubjects,
  } = useDistinctStrataSubjects({
    parentIdentifier: pathway,
    perPage: 12,
  });

  const defaultEyebrow = isRn
    ? "Authoritative NCLEX-RN Academic Records"
    : "Authoritative NCLEX-PN Academic Records";
  const defaultHeading = isRn
    ? "Verified RN Practice Examinations & Clinical Subjects"
    : "Verified PN Practice Examinations & Clinical Subjects";
  const defaultSubheading =
    "All examination modules and subject blueprints below are queried live from the PrepFord academic strata backend. Real records are displayed with actual metadata and zero static catalog substitution.";

  return (
    <section
      data-testid={`${pathway.toLowerCase().replace("_", "-")}-backend-catalogue`}
      className={`py-16 sm:py-20 lg:py-24 bg-background ${className}`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end mb-10">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-teal-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-300 border border-teal-300/30">
              {isRn ? <GraduationCap className="h-3.5 w-3.5" /> : <Stethoscope className="h-3.5 w-3.5" />}
              <span>{eyebrow || defaultEyebrow}</span>
            </div>
            <h2 className="font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {heading || defaultHeading}
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              {subheading || defaultSubheading}
            </p>
          </div>

          {/* View Tab Switcher & Search Bar */}
          <div className="w-full lg:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div
              role="tablist"
              aria-label="Catalogue view options"
              className="inline-flex rounded-xl bg-muted p-1 border border-border"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "exams"}
                onClick={(e) => {
                  e.preventDefault();
                  setActiveTab("exams");
                }}
                data-testid="catalogue-tab-exams"
                className={`flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer select-none ${
                  activeTab === "exams"
                    ? "bg-white dark:bg-slate-800 text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <FileQuestion className="h-4 w-4 text-teal-600 dark:text-teal-400 pointer-events-none" />
                <span className="pointer-events-none">
                  {isExamsLoading || examsError
                    ? "Practice Exams"
                    : `Practice Exams (${filteredExams.length})`}
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "subjects"}
                onClick={(e) => {
                  e.preventDefault();
                  setActiveTab("subjects");
                }}
                data-testid="catalogue-tab-subjects"
                className={`flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer select-none ${
                  activeTab === "subjects"
                    ? "bg-white dark:bg-slate-800 text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <BookOpen className="h-4 w-4 text-teal-600 dark:text-teal-400 pointer-events-none" />
                <span className="pointer-events-none">
                  {isSubjectsLoading || subjectsError
                    ? "Subjects"
                    : `Subjects (${filteredSubjects.length})`}
                </span>
              </button>
            </div>

            <div className="relative min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <input
                type="search"
                value={activeTab === "exams" ? examSearch : subjectSearch}
                onChange={(e) =>
                  activeTab === "exams"
                    ? setExamSearch(e.target.value)
                    : setSubjectSearch(e.target.value)
                }
                placeholder={activeTab === "exams" ? "Search exams..." : "Search subjects..."}
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-teal-500/50"
              />
            </div>
          </div>
        </div>

        {/* Tab 1: Practice Examinations */}
        {activeTab === "exams" && (
          <div>
            {isExamsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="exams-loading-skeleton">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="animate-pulse rounded-2xl bg-muted/60 border border-border p-6 space-y-4">
                    <div className="h-4 bg-muted rounded w-24" />
                    <div className="h-6 bg-muted rounded w-3/4" />
                    <div className="h-14 bg-muted rounded w-full" />
                    <div className="h-9 bg-muted rounded w-full" />
                  </div>
                ))}
              </div>
            ) : examsError ? (
              <div
                data-testid="exams-error-state"
                className="rounded-2xl border border-red-200 dark:border-red-950/60 bg-red-50/50 dark:bg-red-950/20 p-8 text-center space-y-4"
              >
                <AlertCircle className="mx-auto h-8 w-8 text-red-600 dark:text-red-400" />
                <div className="max-w-md mx-auto space-y-1">
                  <h3 className="font-semibold text-foreground">Backend Catalogue Unavailable</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground">{examsError}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={refetchExams}
                  className="inline-flex items-center gap-2 rounded-xl"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Retry Request</span>
                </Button>
              </div>
            ) : filteredExams.length === 0 ? (
              <div
                data-testid="exams-empty-state"
                className="rounded-2xl border border-dashed border-border bg-card/60 p-12 text-center space-y-4"
              >
                <Layers className="mx-auto h-10 w-10 text-muted-foreground/60" />
                <div className="max-w-md mx-auto space-y-1">
                  <h3 className="font-semibold text-foreground">No Published Examinations Found</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {examSearch
                      ? `No examination matches query "${examSearch}". Try clearing your search.`
                      : `No practice examinations are currently published in the backend strata for ${pathway.replace("_", "-")}.`}
                  </p>
                </div>
                {examSearch && (
                  <Button variant="ghost" size="sm" onClick={() => setExamSearch("")}>
                    Clear Search Filter
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="exams-list">
                {filteredExams.map((exam) => (
                  <Card
                    key={exam.id || exam.guidId}
                    data-testid={`exam-card-${exam.id}`}
                    className="flex flex-col justify-between rounded-2xl bg-card border border-border shadow-xs hover:shadow-md transition-shadow"
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <Badge variant="outline" className="text-[11px] font-semibold border-teal-500/30 text-teal-700 dark:text-teal-300 bg-teal-50/50 dark:bg-teal-950/40">
                          {exam.difficulty || "Clinical Assessment"}
                        </Badge>
                        {exam.code && (
                          <span className="text-[11px] font-mono text-muted-foreground">
                            {exam.code}
                          </span>
                        )}
                      </div>
                      <CardTitle className="font-serif text-lg font-bold text-foreground">
                        {exam.title}
                      </CardTitle>
                      {exam.description && (
                        <CardDescription className="text-xs sm:text-sm line-clamp-2 mt-1">
                          {exam.description}
                        </CardDescription>
                      )}
                    </CardHeader>

                    <CardContent className="pt-0 space-y-2">
                      <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground pt-2 border-t border-border/60">
                        {exam.sectionsCount !== undefined && (
                          <div className="flex items-center gap-1.5">
                            <Layers className="h-3 w-3 text-teal-600 dark:text-teal-400" />
                            <span>{exam.sectionsCount} Sections</span>
                          </div>
                        )}
                        {exam.level && (
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-3 w-3 text-teal-600 dark:text-teal-400" />
                            <span>Level: {exam.level}</span>
                          </div>
                        )}
                      </div>
                    </CardContent>

                    <CardFooter className="pt-3 border-t border-border/50">
                      <Button
                        asChild
                        size="sm"
                        className="w-full bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold rounded-xl text-xs"
                      >
                        <Link href={`/dashboards/${dashboardName}/vista/assessment/exams/distinct/overview`}>
                          <span>Open in Student Workspace</span>
                          <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Clinical Subjects */}
        {activeTab === "subjects" && (
          <div>
            {isSubjectsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="subjects-loading-skeleton">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="animate-pulse rounded-2xl bg-muted/60 border border-border p-6 space-y-4">
                    <div className="h-4 bg-muted rounded w-24" />
                    <div className="h-6 bg-muted rounded w-3/4" />
                    <div className="h-14 bg-muted rounded w-full" />
                    <div className="h-9 bg-muted rounded w-full" />
                  </div>
                ))}
              </div>
            ) : subjectsError ? (
              <div
                data-testid="subjects-error-state"
                className="rounded-2xl border border-red-200 dark:border-red-950/60 bg-red-50/50 dark:bg-red-950/20 p-8 text-center space-y-4"
              >
                <AlertCircle className="mx-auto h-8 w-8 text-red-600 dark:text-red-400" />
                <div className="max-w-md mx-auto space-y-1">
                  <h3 className="font-semibold text-foreground">Backend Catalogue Unavailable</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground">{subjectsError}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={refetchSubjects}
                  className="inline-flex items-center gap-2 rounded-xl"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Retry Request</span>
                </Button>
              </div>
            ) : filteredSubjects.length === 0 ? (
              <div
                data-testid="subjects-empty-state"
                className="rounded-2xl border border-dashed border-border bg-card/60 p-12 text-center space-y-4"
              >
                <BookOpen className="mx-auto h-10 w-10 text-muted-foreground/60" />
                <div className="max-w-md mx-auto space-y-1">
                  <h3 className="font-semibold text-foreground">No Published Subjects Found</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {subjectSearch
                      ? `No subject matches query "${subjectSearch}". Try clearing your search.`
                      : `No curriculum subjects are currently published in the backend strata for ${pathway.replace("_", "-")}.`}
                  </p>
                </div>
                {subjectSearch && (
                  <Button variant="ghost" size="sm" onClick={() => setSubjectSearch("")}>
                    Clear Search Filter
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="subjects-list">
                {filteredSubjects.map((subject) => (
                  <Card
                    key={subject.id || subject.guidId}
                    data-testid={`subject-card-${subject.id}`}
                    className="flex flex-col justify-between rounded-2xl bg-card border border-border shadow-xs hover:shadow-md transition-shadow"
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <Badge variant="outline" className="text-[11px] font-semibold border-teal-500/30 text-teal-700 dark:text-teal-300 bg-teal-50/50 dark:bg-teal-950/40">
                          {subject.code || "Clinical Subject"}
                        </Badge>
                        {subject.unitsCount !== undefined && (
                          <span className="text-[11px] font-medium text-muted-foreground">
                            {subject.unitsCount} Units
                          </span>
                        )}
                      </div>
                      <CardTitle className="font-serif text-lg font-bold text-foreground">
                        {subject.name}
                      </CardTitle>
                      {subject.description && (
                        <CardDescription className="text-xs sm:text-sm line-clamp-2 mt-1">
                          {subject.description}
                        </CardDescription>
                      )}
                    </CardHeader>

                    <CardFooter className="pt-3 border-t border-border/50">
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="w-full font-semibold rounded-xl text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Link href={`/dashboards/${dashboardName}/vista/learning/subjects/distinct`}>
                          <span>Explore Subject Units</span>
                          <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default BackendLearningCatalogue;
