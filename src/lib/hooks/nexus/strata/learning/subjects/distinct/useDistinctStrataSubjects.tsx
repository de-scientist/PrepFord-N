'use client';

import { useCallback, useEffect, useState } from "react";
import { strataService } from "@/lib/services/nexus/strata/strataService";

export interface StrataItem {
  id: number;
  guidId: string;

  name: string;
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

  // Parent Course info
  courseId?: number;
  courseGuidId?: string;
  courseName?: string;

  unitsCount?: number;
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

export function isPublishedStrataSubject(item: StrataItem): boolean {
  if (item.status && INACTIVE_STATUSES.has(item.status.trim().toLowerCase())) {
    return false;
  }
  return true;
}

export const useDistinctStrataSubjects = ({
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
  const [subjects, setSubjects] = useState<StrataItem[]>([]);
  const [filteredSubjects, setFilteredSubjects] = useState<StrataItem[]>([]);
  const [subjectSearch, setSubjectSearch] = useState("");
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

    const fetchSubjects = async () => {
      setIsLoading(true);
      setError(null);
      // Clear stale records immediately so contradictory data is never shown
      setSubjects([]);
      setFilteredSubjects([]);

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
          "Subject",
          FETCH_TYPE,
          {
            identifier: parentIdentifier,
            dynamicPage: page,
            dynamicPerPage: perPage,
            dynamicSearch: subjectSearch || "",
            ...(sortColumn ? { dynamicSortColumn: sortColumn } : {}),
            dynamicSortDirection: sortDirection,
          }
        );

        if (!active) return;

        if (result?.error) {
          throw new Error(result.error);
        }

        const rawItems = Array.isArray(result?.data?.items) ? result.data.items : [];
        const publishedItems = rawItems.filter(isPublishedStrataSubject);
        const totalItems =
          typeof result?.data?.skewTotal === "number"
            ? publishedItems.length === rawItems.length
              ? result.data.skewTotal
              : publishedItems.length
            : publishedItems.length;
        const totalPages = result?.data?.skewTotalPages ?? 1;

        setSubjects(publishedItems);
        setFilteredSubjects(publishedItems);
        setSkewTotal(totalItems);
        setSkewTotalPages(totalPages);

      } catch (err) {
        if (!active) return;
        const message =
          err instanceof Error ? err.message : "Unable to load subjects from backend.";
        console.error("❌ [useDistinctStrataSubjects] Failed to fetch Subjects:", err);
        setError(message);
        setSubjects([]);
        setFilteredSubjects([]);
        setSkewTotal(0);
        setSkewTotalPages(1);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    fetchSubjects();

    return () => {
      active = false;
    };
  }, [parentIdentifier, subjectSearch, page, perPage, sortColumn, sortDirection, reloadKey]);

  useEffect(() => {
    setFilteredSubjects(subjects);
  }, [subjects]);

  return {
    subjects,
    skewTotal,
    skewTotalPages,
    filteredSubjects,
    subjectSearch,
    setSubjectSearch,
    isLoading,
    error,
    refetch,
  };
};

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────




// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The End By : B.L.S.M.C ;  -  Skewblanc - The Winds Chase Us ⚓
// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
