"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import type { NclexPathwayId } from "@/lib/frontend-data/types";
import type { AiPageContext } from "@/lib/ai/types";

interface PrepFordAiContextValue {
  pathway: NclexPathwayId;
  isOpen: boolean;
  openAi: (initialPrompt?: string) => void;
  closeAi: () => void;
  toggleAi: () => void;
  pageContext: AiPageContext | null;
  setPageContext: (ctx: AiPageContext | null) => void;
  pendingPrompt: string | null;
  clearPendingPrompt: () => void;
}

const PrepFordAiContext = createContext<PrepFordAiContextValue | null>(null);

export function PrepFordAiProvider({
  pathway,
  children,
}: {
  pathway: NclexPathwayId;
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [pageContext, setPageContextState] = useState<AiPageContext | null>(null);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  const openAi = useCallback((initialPrompt?: string) => {
    if (initialPrompt && initialPrompt.trim()) {
      setPendingPrompt(initialPrompt.trim());
    }
    setIsOpen(true);
  }, []);

  const closeAi = useCallback(() => setIsOpen(false), []);
  const toggleAi = useCallback(() => setIsOpen((v) => !v), []);
  const clearPendingPrompt = useCallback(() => setPendingPrompt(null), []);

  const setPageContext = useCallback(
    (ctx: AiPageContext | null) => {
      if (!ctx) {
        setPageContextState(null);
        return;
      }
      // Enforce active pathway boundary
      setPageContextState({ ...ctx, pathway });
    },
    [pathway]
  );

  return (
    <PrepFordAiContext.Provider
      value={{
        pathway,
        isOpen,
        openAi,
        closeAi,
        toggleAi,
        pageContext,
        setPageContext,
        pendingPrompt,
        clearPendingPrompt,
      }}
    >
      {children}
    </PrepFordAiContext.Provider>
  );
}

export function usePrepFordAi(): PrepFordAiContextValue {
  const ctx = useContext(PrepFordAiContext);
  if (!ctx) {
    throw new Error("usePrepFordAi must be used inside PrepFordAiProvider");
  }
  return ctx;
}

export function useOptionalPrepFordAi(): PrepFordAiContextValue | null {
  return useContext(PrepFordAiContext);
}
