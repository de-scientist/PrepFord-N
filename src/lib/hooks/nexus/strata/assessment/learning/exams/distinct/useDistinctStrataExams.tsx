'use client';

import { useCallback, useEffect, useState } from "react";
import { strataService } from "@/lib/services/nexus/strata/strataService";

export interface StrataItem {
  id: number;
  guidId: string;

  title?: string;
  name?: string;
  description?: string;

  target?: string;
  type?: string;
  code?: string;
  status?: string;

  segment?: string;
  fragment?: string;
  link?: string;

  ratings?: number;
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
  language?: string;

  createdAt?: string;
  updatedAt?: string;

  // Parent Assessment info
  assessmentId?: number;
  assessmentGuidId?: string;
  assessmentName?: string;

  sectionsCount?: number;
}

const INACTIVE_STATUSES = new Set([
  "inactive",
  "archived",
  "draft",
  "deleted",
  "retired",
  "unpublished",
  "disabled",
]);

export function isPublishedStrataExam(item: StrataItem): boolean {
  if (item.status && INACTIVE_STATUSES.has(item.status.trim().toLowerCase())) {
    return false;
  }
  return true;
}

export const useDistinctStrataExams = ({
  parentIdentifier,   //  PARENT STRATA IDENTIFIER
  page = 1,
  perPage = 20,
  sortColumn = null,
  sortDirection = "asc",
}: {
  parentIdentifier: string;   //  PARENT STRATA IDENTIFIER - REQUIRED.
  page?: number;
  perPage?: number;
  sortColumn?: keyof StrataItem | null;
  sortDirection?: "asc" | "desc";
}) => {
  const [exams, setExams] = useState<StrataItem[]>([]);
  const [filteredExams, setFilteredExams] = useState<StrataItem[]>([]);
  const [examSearch, setExamSearch] = useState("");
  const [skewTotal, setSkewTotal] = useState<number>(0);
  const [skewTotalPages, setSkewTotalPages] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);
  const FETCH_TYPE = 'DistinctFetch';

  const refetch = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let active = true;

    const fetchExams = async () => {
      setIsLoading(true);
      setError(null);
      // Clear stale records immediately so contradictory data is never shown
      setExams([]);
      setFilteredExams([]);

      try {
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
            identifier: parentIdentifier,
            dynamicPage: page,
            dynamicPerPage: perPage,
            dynamicSearch: examSearch || "",
            ...(sortColumn ? { dynamicSortColumn: sortColumn } : {}),
            dynamicSortDirection: sortDirection,
          }
        );

        if (!active) return;

        if (result?.error) {
          throw new Error(result.error);
        }

        const rawItems = Array.isArray(result?.data?.items) ? result.data.items : [];
        const publishedItems = rawItems.filter(isPublishedStrataExam);
        const totalItems =
          typeof result?.data?.skewTotal === "number"
            ? publishedItems.length === rawItems.length
              ? result.data.skewTotal
              : publishedItems.length
            : publishedItems.length;
        const totalPages = result?.data?.skewTotalPages ?? 1;

        setExams(publishedItems);
        setFilteredExams(publishedItems);
        setSkewTotal(totalItems);
        setSkewTotalPages(totalPages);

      } catch (err) {
        if (!active) return;
        const message =
          err instanceof Error ? err.message : "Unable to load examinations from backend.";
        console.error("❌ [useDistinctStrataExams] Failed to fetch Exams:", err);
        setError(message);
        setExams([]);
        setFilteredExams([]);
        setSkewTotal(0);
        setSkewTotalPages(1);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    fetchExams();

    return () => {
      active = false;
    };
  }, [parentIdentifier, examSearch, page, perPage, sortColumn, sortDirection, reloadKey]);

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
    isLoading,
    error,
    refetch,
  };
};

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────




// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The End By : B.L.S.M.C ;  -  Skewblanc - The Winds Chase Us ⚓
// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
