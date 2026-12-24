"use client";

import React, { useEffect, useState, useCallback } from "react";
import { ChevronLeft, ChevronRight, Plus, RotateCw, Sparkles } from "lucide-react";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import { getFrontendDataService, pathwayFromSlug } from "@/lib/frontend-data/service";
import { computeSm2Schedule, RecallRating } from "@/lib/learner/sm2Scheduler";
import type {
  FrontendFlashcardDeck,
  PathwaySlug,
  Sm2Rating,
} from "@/lib/frontend-data/types";
import { DevSimulationBanner, EmptyState, ErrorState, LoadingCardSkeleton } from "@/components/ui/state-views";
import { ProgressBar } from "@/components/ui/progress";
import { PrepFordPageHeader } from "@/components/learner/PrepFordDesignSystem";
import { useOptionalPrepFordAi } from "@/components/ai/PrepFordAiContext";

export function FlashcardsWorkspace({ pathwaySlug }: { pathwaySlug: PathwaySlug }) {
  const ai = useOptionalPrepFordAi();
  const pathway = pathwayFromSlug(pathwaySlug);
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];
  const base = `/dashboards/${pathwaySlug}`;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [decks, setDecks] = useState<FrontendFlashcardDeck[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  const [cardIndex, setCardIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Add Deck / Add Card Forms (dev simulated mode only)
  const [newDeckTitle, setNewDeckTitle] = useState("");
  const [newCardFront, setNewCardFront] = useState("");
  const [newCardBack, setNewCardBack] = useState("");
  const [showCreateDeck, setShowCreateDeck] = useState(false);
  const [showAddCard, setShowAddCard] = useState(false);

  const svc = getFrontendDataService();
  const isSimulated = svc.isSimulated;

  const loadDecks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const d = await getFrontendDataService().listFlashcardDecks(pathway);
      setDecks(d);
      setSelectedDeckId((prev) => prev ?? d[0]?.id ?? null);
      setCardIndex(0);
      setRevealed(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load flashcard decks.");
    } finally {
      setLoading(false);
    }
  }, [pathway]);

  useEffect(() => {
    loadDecks();
  }, [loadDecks]);

  const activeDeck = decks.find((d) => d.id === selectedDeckId) ?? decks[0] ?? null;
  const totalCards = activeDeck?.cards.length ?? 0;
  const safeIndex = totalCards > 0 ? Math.min(Math.max(0, cardIndex), totalCards - 1) : 0;
  const activeCard = activeDeck?.cards[safeIndex] ?? null;

  const handlePrevious = useCallback(() => {
    if (totalCards <= 1 || safeIndex <= 0) return;
    setCardIndex((idx) => Math.max(0, idx - 1));
    setRevealed(false);
  }, [totalCards, safeIndex]);

  const handleNext = useCallback(() => {
    if (totalCards <= 1 || safeIndex >= totalCards - 1) return;
    setCardIndex((idx) => Math.min(totalCards - 1, idx + 1));
    setRevealed(false);
  }, [totalCards, safeIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.key === "ArrowLeft") {
        handlePrevious();
      } else if (e.key === "ArrowRight") {
        handleNext();
      } else if (e.key === " " && activeCard) {
        e.preventDefault();
        setRevealed((r) => !r);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handlePrevious, handleNext, activeCard]);

  useEffect(() => {
    if (!ai || loading) return;
    ai.setPageContext({
      route: `/dashboards/${pathwaySlug}/vista/study/flashcards`,
      pageType: "flashcards",
      pathway,
      flashcards: {
        activeDeckTitle: activeDeck?.title,
        dueCount: activeDeck?.cards.length,
      },
    });
  }, [ai, loading, pathwaySlug, pathway, activeDeck]);

  const handleRate = async (rating: Sm2Rating) => {
    if (!activeDeck || !activeCard) return;
    setStatusNotice(null);

    if (isSimulated) {
      const updated = await getFrontendDataService().reviewFlashcard(
        activeDeck.id,
        activeCard.id,
        rating
      );
      setDecks((prev) =>
        prev.map((d) =>
          d.id === activeDeck.id
            ? { ...d, cards: d.cards.map((c) => (c.id === updated.id ? updated : c)) }
            : d
        )
      );
    } else {
      const sm2 = computeSm2Schedule(
        rating as unknown as RecallRating,
        activeCard.intervalDays,
        activeCard.easeFactor,
        activeCard.repetitions
      );
      const updatedCard = {
        ...activeCard,
        intervalDays: sm2.intervalDays,
        easeFactor: sm2.easeFactor,
        repetitions: sm2.repetitionCount,
        dueAt: sm2.nextDueAt,
      };
      setDecks((prev) =>
        prev.map((d) =>
          d.id === activeDeck.id
            ? { ...d, cards: d.cards.map((c) => (c.id === updatedCard.id ? updatedCard : c)) }
            : d
        )
      );
      setStatusNotice(
        `Session SM-2 interval updated to ${sm2.intervalDays}d (in-session only; cross-device persistence awaits backend endpoint).`
      );
    }

    setReviewedCount((c) => c + 1);
    setRevealed(false);
    if (safeIndex < totalCards - 1) {
      setCardIndex((idx) => Math.min(totalCards - 1, idx + 1));
    }
  };

  const handleCreateDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSimulated || !newDeckTitle.trim()) return;
    const created = await getFrontendDataService().createFlashcardDeck({
      pathway,
      title: newDeckTitle,
      description: `Custom ${profile.shortLabel} flashcard deck`,
      clientNeedCode: profile.clientNeeds[0].code,
    });
    setDecks((prev) => [created, ...prev]);
    setSelectedDeckId(created.id);
    setCardIndex(0);
    setRevealed(false);
    setNewDeckTitle("");
    setShowCreateDeck(false);
  };

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSimulated || !activeDeck || !newCardFront.trim() || !newCardBack.trim()) return;
    const card = await getFrontendDataService().addFlashcard(activeDeck.id, {
      front: newCardFront,
      back: newCardBack,
      clientNeedCode: activeDeck.clientNeedCode,
    });
    setDecks((prev) =>
      prev.map((d) => (d.id === activeDeck.id ? { ...d, cards: [...d.cards, card] } : d))
    );
    setNewCardFront("");
    setNewCardBack("");
    setShowAddCard(false);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <LoadingCardSkeleton rows={3} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <ErrorState title="Unable to Load Flashcards" description={error} onRetry={loadDecks} />
      </div>
    );
  }

  const progressPercent = totalCards > 0 ? Math.round(((safeIndex + 1) / totalCards) * 100) : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <DevSimulationBanner
        title={`${profile.displayName} SM-2 Spaced Repetition Flashcards (Dev Mode)`}
        description="Flip cards, browse multi-card sections with Next/Previous, rate recall quality (Again / Hard / Good / Easy), and create custom decks in local dev storage."
      />

      <PrepFordPageHeader
        eyebrow="SM-2 Spaced Repetition"
        title={`${profile.displayName} Flashcard Studio`}
        description={`Reviewed this session: ${reviewedCount} ${reviewedCount === 1 ? "card" : "cards"}. Use Next/Previous or keyboard arrows to navigate cards, and Space to flip.`}
        breadcrumbs={[
          { label: "Dashboard", href: base },
          { label: "Study Library", href: `${base}/vista/study/hub` },
          { label: "Flashcards" },
        ]}
        actions={
          isSimulated ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowCreateDeck((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A6265] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#193B42] cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                New Deck
              </button>
              {activeDeck && (
                <button
                  type="button"
                  onClick={() => setShowAddCard((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-[#193B42] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add Card
                </button>
              )}
            </div>
          ) : null
        }
      />

      {statusNotice && (
        <div
          role="status"
          className="rounded-xl border border-[#D6E9E3] bg-[#F1F6F4] px-4 py-2.5 text-xs font-medium text-[#193B42] dark:border-teal-900/50 dark:bg-teal-950/30 dark:text-teal-200"
        >
          {statusNotice}
        </div>
      )}

      {showCreateDeck && isSimulated && (
        <form
          onSubmit={handleCreateDeck}
          className="flex flex-col gap-3 rounded-2xl border border-[#D6E9E3] bg-white p-4 sm:flex-row dark:border-teal-900 dark:bg-slate-900"
        >
          <input
            type="text"
            required
            value={newDeckTitle}
            onChange={(e) => setNewDeckTitle(e.target.value)}
            placeholder="Deck title (e.g., Pediatric Milestones)"
            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#0A6265] px-4 py-2 text-xs font-bold text-white hover:bg-[#193B42] cursor-pointer"
          >
            Create Deck
          </button>
        </form>
      )}

      {showAddCard && activeDeck && isSimulated && (
        <form
          onSubmit={handleAddCard}
          className="space-y-3 rounded-2xl border border-[#D6E9E3] bg-white p-4 dark:border-teal-900 dark:bg-slate-900"
        >
          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
            Add Card to &ldquo;{activeDeck.title}&rdquo;
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={newCardFront}
              onChange={(e) => setNewCardFront(e.target.value)}
              placeholder="Front prompt / clinical question"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="text"
              required
              value={newCardBack}
              onChange={(e) => setNewCardBack(e.target.value)}
              placeholder="Back answer / clinical rationale"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#0A6265] px-4 py-2 text-xs font-bold text-white hover:bg-[#193B42] cursor-pointer"
          >
            Save Card
          </button>
        </form>
      )}

      {decks.length === 0 ? (
        <EmptyState
          title="No Flashcard Decks Available"
          description={`No ${profile.displayName} flashcard decks were returned.`}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Deck / Section Selector */}
          <div className="space-y-2.5" aria-label="Flashcard sections">
            {decks.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setSelectedDeckId(d.id);
                  setCardIndex(0);
                  setRevealed(false);
                }}
                className={`w-full rounded-2xl border p-4 text-left transition cursor-pointer ${
                  activeDeck?.id === d.id
                    ? "border-[#0A6265] bg-[#F1F6F4] ring-1 ring-[#0A6265] dark:border-teal-400 dark:bg-teal-950/30"
                    : "border-slate-200 bg-white hover:border-[#0A6265]/40 dark:border-slate-800 dark:bg-slate-900"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="rounded bg-[#193B42] px-2 py-0.5 text-white dark:bg-teal-700">
                    {d.clientNeedCode}
                  </span>
                  <span className="text-slate-500">
                    {d.cards.length} {d.cards.length === 1 ? "card" : "cards"}
                  </span>
                </div>
                <p className="mt-2 text-sm font-bold text-[#193B42] dark:text-white">{d.title}</p>
                {d.description && (
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{d.description}</p>
                )}
              </button>
            ))}
          </div>

          {/* Active Review Card */}
          <div className="lg:col-span-2">
            {!activeCard ? (
              <EmptyState
                title="No cards in this section yet"
                description="Select another section on the left to study available clinical flashcards."
              />
            ) : (
              <div className="flex min-h-[360px] flex-col justify-between rounded-3xl border border-[#D6E9E3] bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-bold text-[#193B42] dark:text-white">
                      {activeDeck?.title} · Card {safeIndex + 1} of {totalCards}
                    </span>
                    <span>
                      Interval: {activeCard.intervalDays}d · Ease {activeCard.easeFactor}
                    </span>
                  </div>
                  <ProgressBar value={progressPercent} size="sm" />
                </div>

                <div className="my-6 text-center">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#D6E9E3]/70 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#0A6265] dark:bg-teal-950/60 dark:text-teal-300">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    {revealed ? "Clinical Answer" : "Prompt"}
                  </span>
                  <p className="mt-4 text-lg font-bold leading-relaxed text-[#193B42] dark:text-white">
                    {revealed ? activeCard.back : activeCard.front}
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handlePrevious}
                      disabled={safeIndex <= 0}
                      aria-label="Previous flashcard"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F1F6F4] px-4 py-2.5 text-xs font-bold text-[#193B42] transition hover:bg-[#D6E9E3] disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      Previous
                    </button>

                    <button
                      type="button"
                      onClick={() => setRevealed((r) => !r)}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#0A6265] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#193B42] cursor-pointer"
                    >
                      <RotateCw className="h-4 w-4" aria-hidden="true" />
                      {revealed ? "Show Prompt" : "Reveal Answer"}
                    </button>

                    <button
                      type="button"
                      onClick={handleNext}
                      disabled={safeIndex >= totalCards - 1}
                      aria-label="Next flashcard"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F1F6F4] px-4 py-2.5 text-xs font-bold text-[#193B42] transition hover:bg-[#D6E9E3] disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 cursor-pointer"
                    >
                      Next
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  {revealed && (
                    <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <p className="text-center text-xs font-semibold text-slate-500">
                        Rate recall quality (SM-2 Scheduler):
                      </p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {(
                          [
                            { rating: 0 as Sm2Rating, label: "Again (1d)", cls: "bg-rose-600 hover:bg-rose-700" },
                            { rating: 1 as Sm2Rating, label: "Hard", cls: "bg-[#C58B43] hover:bg-[#a67232]" },
                            { rating: 2 as Sm2Rating, label: "Good", cls: "bg-[#0A6265] hover:bg-[#193B42]" },
                            { rating: 3 as Sm2Rating, label: "Easy", cls: "bg-emerald-600 hover:bg-emerald-700" },
                          ]
                        ).map((btn) => (
                          <button
                            key={btn.rating}
                            type="button"
                            onClick={() => handleRate(btn.rating)}
                            className={`rounded-xl px-3 py-2 text-xs font-bold text-white transition cursor-pointer ${btn.cls}`}
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
