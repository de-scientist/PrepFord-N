'use client';

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { devLog } from "@/lib/utils/devLog";
import { strataService } from "@/lib/services/nexus/strata/strataService";
import {
  filterNclexCatalogueRecords,
  reconcileFilteredPagination,
  resolveNclexPathway,
} from "@/lib/config/nclexProgramIdentity";

export interface StrataItem {
  id: number;
  guidId: string;

  title?: string;
  name?: string;
  description?: string;

  target?: string;
  type?: string;
  accessType?: string;
  code?: string;
  status?: string;

  segment?: string;
  fragment?: string;
  link?: string;

  rating?: number;
  version?: string;
  tag?: string;

  level?: string;
  difficulty?: string;
  order?: string;

  season?: string;
  module?: string;
  year?: number;

  resources?: string;
  prerequisites?: string;
  objectives?: string;
  instructions?: string;

  isFeatured?: boolean;
  hasCertificate?: boolean;
  language?: string;

  createdAt?: string;
  updatedAt?: string;

  // Parent Assessment info
  assessmentId?: number;
  assessmentGuidId?: string;
  assessmentName?: string;

  programId?: number;
  programGuidId?: string;
  programName?: string;

  courseId?: number;
  courseGuidId?: string;
  courseName?: string;

  subjectId?: number;
  subjectGuidId?: string;
  subjectName?: string;

  sectionsCount?: number;
  questionsCount?: number;
  attemptsAllowed?: number;
  passMark?: number;
  totalMarks?: number;
  duration?: number;

  examActions?: {
    id: number;
    guidId: string;
    userId: number;
    actionContent?: string;
    residualDuration?: number;
    attemptCount: number;
    isAttempted: boolean;
    status?: string;
    description?: string;
    createdAt: string;
  }[];
}

// dynamicLearningStrataName
export type LearningStrata =
  | "program"
  | "course"
  | "subject"
  | "unit"
  | "lesson"
  | "topic"
  | "concept"
  | "fact";

export const useNominalStrataExams = ({
  parentIdentifier,   //  PARENT STRATA IDENTIFIER
  page = 1,
  perPage = 20,
  sortColumn = null,
  sortDirection = "asc",
  dynamicLearningStrataName = null,
  pathway,
}: {
  parentIdentifier: string;   //  PARENT STRATA IDENTIFIER - REQUIRED.
  page?: number;
  perPage?: number;
  sortColumn?: keyof StrataItem | null;
  sortDirection?: "asc" | "desc";
  dynamicLearningStrataName?: LearningStrata | null;
  pathway?: "NCLEX_RN" | "NCLEX_PN";
}) => {
  const pathname = usePathname();
  const [exams, setExams] = useState<StrataItem[]>([]);
  const [filteredExams, setFilteredExams] = useState<StrataItem[]>([]);
  const [examSearch, setExamSearch] = useState("");
  const [skewTotal, setSkewTotal] = useState<number>(0);
  const [skewTotalPages, setSkewTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const FETCH_TYPE = 'NominalFetch';

  const inferredPathway =
    pathway ??
    resolveNclexPathway(parentIdentifier, "assessment") ??
    (pathname?.includes("/nclex-pn")
      ? "NCLEX_PN"
      : pathname?.includes("/nclex-rn")
        ? "NCLEX_RN"
        : undefined);

  const fetchExams = useCallback(async () => {
    if (!parentIdentifier) {
      setExams([]);
      setFilteredExams([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      devLog("[useNominalStrataExams] Fetching Exams", {
        examSearch,
        page,
        perPage,
        sortColumn,
        sortDirection,
        pathway: inferredPathway,
      });

      const result = await strataService<{
        items: StrataItem[];
        skewPage: number;
        skewPerPage: number;
        skewTotal: number;
        skewTotalPages: number;
        skewSearch?: string | null;
        skewSort?: string | null;
        skewColumnSort?: string | null;
      }>(
        "Exam",
        FETCH_TYPE,
        {
          identifier: parentIdentifier,  // PARENT STRATA IDENTIFIER PASSED TO BACKEND AS "identifier" PARAMETER
          ...(inferredPathway ? { pathway: inferredPathway } : {}),
          dynamicPage: page,
          dynamicPerPage: perPage,
          dynamicSearch: examSearch || "",
          dynamicSortColumn: sortColumn,
          dynamicSortDirection: sortDirection,
          dynamicLearningStrataName: dynamicLearningStrataName ?? "",
        }
      );

      if (result?.error) {
        throw new Error(result.error);
      }

      const rawItems = result?.data?.items ?? [];
      const resolvedPathway =
        inferredPathway ?? resolveNclexPathway(parentIdentifier, "assessment");
      const items = resolvedPathway
        ? filterNclexCatalogueRecords(rawItems, { pathway: resolvedPathway, kind: "exam" })
        : rawItems;
      const reconciled = reconcileFilteredPagination({
        beforeCount: rawItems.length,
        afterCount: items.length,
        skewTotal: result?.data?.skewTotal ?? items.length,
        skewTotalPages: result?.data?.skewTotalPages ?? 1,
        perPage,
      });

      setExams(items);
      setFilteredExams(items);
      setSkewTotal(reconciled.skewTotal);
      setSkewTotalPages(reconciled.skewTotalPages);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unable to load examinations.";
      setError(msg);
      devLog("[useNominalStrataExams] Failed to fetch Exams:", msg);
    } finally {
      setLoading(false);
    }
  }, [
    parentIdentifier,
    inferredPathway,
    examSearch,
    page,
    perPage,
    sortColumn,
    sortDirection,
    dynamicLearningStrataName,
  ]);

  useEffect(() => {
    fetchExams();
  }, [fetchExams]);

  // Pass Exams when search changes [ Frontend is just to display !]
  useEffect(() => {
    setFilteredExams(exams);
  }, [exams]);

  return {
    exams,
    skewTotal,
    skewTotalPages,
    filteredExams,
    examSearch,
    setExamSearch,
    loading,
    error,
    retry: fetchExams,
  };
};
