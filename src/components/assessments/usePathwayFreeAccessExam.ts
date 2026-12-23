"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  capFreeAccessQuestions,
  evaluateFreeAccessExamState,
  extractBackendFreeAllowance,
  normalizeLearnerKey,
  readClientFreeAllowance,
  reconcileFreeAllowance,
  recordFreeAccessQuestionAttempt,
  type ClientFreeAllowanceState,
  type FreeAccessPathway,
} from "@/lib/learner/freeAccessEntitlement";

interface AnswerEntryLike {
  questionId: number;
  examGuidId?: string;
  savedAt?: string;
}

export function usePathwayFreeAccessExam(params: {
  pathwaySlug: "nclex-rn" | "nclex-pn";
  examSession: {
    exam?: {
      guidId?: string;
      accessType?: string;
      title?: string;
      questionsCount?: number;
    };
  } | null | undefined;
  hasFullAccess: boolean;
  subscriptionLoading: boolean;
  user: { guidId?: string | null; id?: number | string | null; email?: string | null } | null | undefined;
  userLoading: boolean;
  guestLocked: boolean;
  answers: Record<number, AnswerEntryLike>;
}) {
  const {
    pathwaySlug,
    examSession,
    hasFullAccess,
    subscriptionLoading,
    user,
    userLoading,
    guestLocked,
    answers,
  } = params;

  const pathway: FreeAccessPathway =
    pathwaySlug === "nclex-pn" ? "NCLEX_PN" : "NCLEX_RN";
  const isPublicAccess = examSession?.exam?.accessType === "Public";
  const learnerKey = useMemo(() => normalizeLearnerKey(user), [user]);

  const backendAllowance = useMemo(
    () =>
      extractBackendFreeAllowance(examSession) ??
      extractBackendFreeAllowance(examSession?.exam),
    [examSession]
  );

  const [clientAllowance, setClientAllowance] = useState<ClientFreeAllowanceState>(() =>
    readClientFreeAllowance(pathway, learnerKey)
  );

  useEffect(() => {
    setClientAllowance(readClientFreeAllowance(pathway, learnerKey));
  }, [pathway, learnerKey]);

  // Consume allowance only on actual saved question submission events, never on mount/rerender.
  useEffect(() => {
    if (
      isPublicAccess ||
      hasFullAccess ||
      subscriptionLoading ||
      userLoading ||
      guestLocked ||
      backendAllowance
    ) {
      return;
    }
    const examGuidId = examSession?.exam?.guidId ?? "exam";
    let latest: ClientFreeAllowanceState | null = null;
    for (const entry of Object.values(answers)) {
      if (!entry || !entry.savedAt) continue;
      const key = `${entry.examGuidId ?? examGuidId}:${entry.questionId}`;
      latest = recordFreeAccessQuestionAttempt(pathway, learnerKey, key);
    }
    if (latest) {
      setClientAllowance(latest);
    }
  }, [
    answers,
    backendAllowance,
    examSession?.exam?.guidId,
    guestLocked,
    hasFullAccess,
    isPublicAccess,
    learnerKey,
    pathway,
    subscriptionLoading,
    userLoading,
  ]);

  const effectiveAllowance = useMemo(
    () => reconcileFreeAllowance(backendAllowance, clientAllowance),
    [backendAllowance, clientAllowance]
  );

  const answeredInExamCount = useMemo(() => {
    const examGuidId = examSession?.exam?.guidId ?? "exam";
    const keys = new Set<string>();
    for (const entry of Object.values(answers)) {
      if (entry && entry.savedAt) {
        keys.add(`${entry.examGuidId ?? examGuidId}:${entry.questionId}`);
      }
    }
    if (!backendAllowance && examSession?.exam?.guidId) {
      const prefix = `${examSession.exam.guidId}:`;
      for (const recordedKey of clientAllowance.recordedQuestionKeys) {
        if (recordedKey.startsWith(prefix)) {
          keys.add(recordedKey);
        }
      }
    }
    return keys.size;
  }, [answers, backendAllowance, clientAllowance.recordedQuestionKeys, examSession?.exam?.guidId]);

  const capQuestions = useCallback(
    <T,>(questions: T[]): T[] => {
      if (guestLocked || subscriptionLoading) return questions;
      return capFreeAccessQuestions(
        questions,
        hasFullAccess,
        isPublicAccess,
        effectiveAllowance,
        answeredInExamCount
      );
    },
    [answeredInExamCount, effectiveAllowance, guestLocked, hasFullAccess, isPublicAccess, subscriptionLoading]
  );

  const evaluateState = useCallback(
    (rawQuestionCount: number, restrictedQuestionCount: number) =>
      evaluateFreeAccessExamState({
        isPublicAccess,
        hasFullAccess,
        subscriptionLoading,
        rawQuestionCount,
        restrictedQuestionCount,
        backendAllowance: effectiveAllowance,
        alreadyAnsweredInExamCount: answeredInExamCount,
      }),
    [answeredInExamCount, effectiveAllowance, hasFullAccess, isPublicAccess, subscriptionLoading]
  );

  return {
    pathway,
    isPublicAccess,
    effectiveAllowance,
    capQuestions,
    evaluateState,
  };
}
