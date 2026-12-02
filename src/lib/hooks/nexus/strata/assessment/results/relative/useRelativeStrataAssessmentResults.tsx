'use client';

import { useEffect, useState } from "react";
import { assessmentService } from "@/lib/services/nexus/strata/assessmentService";
import type { NclexPathway } from "@/lib/auth/learnerAuthorization";

// ───────────────────────────────────────────────────────────────────────────────────────────────────────
// EXAM RESULTS + PER-USER
// ───────────────────────────────────────────────────────────────────────────────────────────────────────
export interface StrataExamResultItem {
  id: number;
  guidId: string;

  // ── Exam Core ─────────────────────────────────────────────────────────────
  title?: string;
  description?: string;
  type?: string;
  accessType?: string;
  code?: string;
  status?: string;
  series?: string;
  segment?: string;
  level?: string;
  difficulty?: string;
  duration?: number;
  year?: number;
  passMark?: number;
  totalMarks?: number;
  attemptsAllowed?: number;
  rating?: number;
  version?: string;
  validFrom?: string;
  validUntil?: string;

  // ── Hierarchy ─────────────────────────────────────────────────────────────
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

  unitId?: number;
  unitGuidId?: string;
  unitName?: string;

  lessonId?: number;
  lessonGuidId?: string;
  lessonName?: string;

  topicId?: number;
  topicGuidId?: string;
  topicName?: string;

  conceptId?: number;
  conceptGuidId?: string;
  conceptName?: string;

  factId?: number;
  factGuidId?: string;
  factName?: string;

  sectionsCount?: number;
  questionsCount?: number;

  // ── Per-User Result ───────────────────────────────────────────────────────
  userId?: number;
  examId?: number;
  examGuidId?: string;

  attemptNumber?: number;
  isAttempted?: boolean;
  attemptedAt?: string;

  score?: number;
  percentageScore?: number;
  grade?: string;
  passed?: boolean;

  timeTaken?: number;
  reviewedAt?: string;

  totalAnswered?: number;
  totalCorrect?: number;
  totalWrong?: number;

  answers?: StrataResultAnswer[];
  wrongQuestionRefs?: StrataResultWrongQuestion[];
  examDetail?: StrataExamDetail | null;

  createdAt?: string;
  updatedAt?: string;
}

export interface StrataExamDetail {
  publishedAt?: string;
  showResultsImmediately?: boolean;
  allowReview?: boolean;
  shuffleQuestions?: boolean;
  isTimed?: boolean;
  timeLimitPerQuestion?: number;
  hasCertificate?: boolean;
  price?: number;
  discount?: number;
  isFree?: boolean;
  currency?: string;
  scoringType?: string;
  instructions?: string;
  resources?: string;
  prerequisites?: string;
  objectives?: string;
  isFeatured?: boolean;
}

export interface StrataResultSection {
  id: number;
  guidId: string;
  name?: string;
  description?: string;
  status?: string;
  totalQuestions?: number;
}

export interface StrataResultAnswer {
  id: number;
  guidId: string;

  userId?: number;
  examId?: number;
  sectionId?: number;
  questionId?: number;
  attemptNumber?: number;

  userAnswerData?: string;
  description?: string;
  isCorrect?: boolean;
  caseSensitive?: boolean;
  scoreWeight?: number;
  allowPartialCredit?: boolean;
  validationRules?: string;

  createdAt?: string;
  updatedAt?: string;
}

export interface StrataResultWrongQuestion {
  questionId: number;
  questionGuidId: string;
  questionText?: string;

  sectionId?: number;
  sectionGuidId?: string;
  sectionName?: string;

  userAnswerData?: string;
  scoreWeight?: number;
}

export interface StrataUserExamResultResponse {
  exam: StrataExamResultItem;
  examDetail?: StrataExamDetail | null;
  sections: StrataResultSection[];

  totalResults: number;
  currentPage: number;
  perPage: number;
  totalPages: number;

  results: StrataExamResultItem[];
}

export const useRelativeStrataAssessmentResults = ({
  page = 1,
  perPage = 20,
  sortColumn = null,
  sortDirection = "asc",
  pathway,
}: {
  page?: number;
  perPage?: number;
  sortColumn?: keyof StrataExamResultItem | null;
  sortDirection?: "asc" | "desc";
  pathway?: NclexPathway;
}) => {
  const [examresults, setExams] = useState<StrataExamResultItem[]>([]);
  const [filteredExamResults, setFilteredExams] = useState<StrataExamResultItem[]>([]);
  const [examResultSearch, setExamResultSearch] = useState("");
  const [skewTotal, setSkewTotal] = useState<number>(0);
  const [skewTotalPages, setSkewTotalPages] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const FETCH_TYPE = "RelativeFetch";

  useEffect(() => {
    let cancelled = false;

    // Clear stale cross-pathway data immediately when pathway changes
    setExams([]);
    setFilteredExams([]);
    setSkewTotal(0);
    setSkewTotalPages(1);
    setError(null);
    setIsLoading(true);

    const fetchExams = async () => {
      try {
        const params: Record<string, unknown> = {
          dynamicPage: page,
          dynamicPerPage: perPage,
          dynamicSearch: examResultSearch || "",
          dynamicSortColumn: sortColumn,
          dynamicSortDirection: sortDirection,
        };
        if (pathway) {
          params.pathway = pathway;
        }

        const result = await assessmentService<{
          exam: StrataExamResultItem;
          examDetail?: unknown;
          sections?: unknown[];
          totalResults: number;
          currentPage: number;
          perPage: number;
          totalPages: number;
          results: StrataExamResultItem[];
        }>("Result", FETCH_TYPE, params);

        if (cancelled) return;

        if (result?.error) {
          throw new Error(result.error);
        }

        const items = result?.data?.results ?? [];
        const totalItems = result?.data?.totalResults ?? items.length;
        const totalPages = result?.data?.totalPages ?? 1;

        setExams(items);
        setFilteredExams(items);
        setSkewTotal(totalItems);
        setSkewTotalPages(totalPages);
      } catch (err: unknown) {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : "Failed to load exam results.";
        setError(message);
        setExams([]);
        setFilteredExams([]);
        setSkewTotal(0);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchExams();
    return () => {
      cancelled = true;
    };
  }, [examResultSearch, page, perPage, sortColumn, sortDirection, pathway]);

  useEffect(() => {
    setFilteredExams(examresults);
  }, [examresults]);

  return {
    examresults,
    skewTotal,
    skewTotalPages,
    filteredExamResults,
    examResultSearch,
    setExamResultSearch,
    isLoading,
    error,
  };
};
