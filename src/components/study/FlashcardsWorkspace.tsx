"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Plus, RotateCw, Sparkles } from "lucide-react";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import { getFrontendDataService, pathwayFromSlug } from "@/lib/frontend-data/service";
import type {
  FrontendFlashcardDeck,
  PathwaySlug,
  Sm2Rating,
} from "@/lib/frontend-data/types";
import { DevSimulationBanner, EmptyState, ErrorState, LoadingCardSkeleton } from "@/components/ui/state-views";
import { useOptionalPrepFordAi } from "@/components/ai/PrepFordAiContext";

export function FlashcardsWorkspace({ pathwaySlug }: { pathwaySlug: PathwaySlug }) {
  const ai = useOptionalPrepFordAi();
  const pathway = pathwayFromSlug(pathwaySlug);
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [decks, setDecks] = useState<FrontendFlashcardDeck[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  const [cardIndex, setCardIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);

  // Add Deck / Add Card Forms
  const [newDeckTitle, setNewDeckTitle] = useState("");
  const [newCardFront, setNewCardFront] = useState("");
  const [newCardBack, setNewCardBack] = useState("");
  const [showCreateDeck, setShowCreateDeck] = useState(false);
  const [showAddCard, setShowAddCard] = useState(false);

  const loadDecks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const d = await getFrontendDataService().listFlashcardDecks(pathway);
      setDecks(d);
      setSelectedDeckId((prev) => prev ?? d[0]?.id ?? null);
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
  const activeCard = activeDeck?.cards[cardIndex] ?? null;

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
    setReviewedCount((c) => c + 1);
    setRevealed(false);
    setCardIndex((idx) => (activeDeck.cards.length > 0 ? (idx + 1) % activeDeck.cards.length : 0));
  };

  const handleCreateDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeckTitle.trim()) return;
    const created = await getFrontendDataService().createFlashcardDeck({
      pathway,
      title: newDeckTitle,
      description: `Custom ${profile.shortLabel} flashcard deck`,
      clientNeedCode: profile.clientNeeds[0].code,
    });
    setDecks((prev) => [created, ...prev]);
    setSelectedDeckId(created.id);
    setCardIndex(0);
    setNewDeckTitle("");
    setShowCreateDeck(false);
  };

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDeck || !newCardFront.trim() || !newCardBack.trim()) return;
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

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <DevSimulationBanner
        title={`${profile.displayName} SM-2 Spaced Repetition Flashcards (Dev Mode)`}
        description="Flip cards, rate recall quality (Again / Hard / Good / Easy) to compute SM-2 intervals, and create custom decks in local dev storage."
      />

      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
            <Sparkles className="h-3.5 w-3.5" />
            SM-2 Spaced Repetition
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {profile.displayName} Flashcard Studio
          </h1>
          <p className="text-xs text-slate-500">Reviewed this session: {reviewedCount} cards</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowCreateDeck((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#142B4A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1e3d68] dark:bg-teal-600"
          >
            <Plus className="h-4 w-4" />
            New Deck
          </button>
          {activeDeck && (
            <button
              type="button"
              onClick={() => setShowAddCard((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <Plus className="h-4 w-4" />
              Add Card
            </button>
          )}
        </div>
      </header>

      {showCreateDeck && (
        <form
          onSubmit={handleCreateDeck}
          className="flex flex-col gap-3 rounded-2xl border border-teal-200 bg-white p-4 sm:flex-row dark:border-teal-900 dark:bg-slate-900"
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
            className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-600"
          >
            Create Deck
          </button>
        </form>
      )}

      {showAddCard && activeDeck && (
        <form
          onSubmit={handleAddCard}
          className="space-y-3 rounded-2xl border border-teal-200 bg-white p-4 dark:border-teal-900 dark:bg-slate-900"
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
            className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-600"
          >
            Save Card
          </button>
        </form>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Deck Selector */}
        <div className="space-y-2.5">
          {decks.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                setSelectedDeckId(d.id);
                setCardIndex(0);
                setRevealed(false);
              }}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                activeDeck?.id === d.id
                  ? "border-teal-600 bg-teal-50/50 ring-1 ring-teal-600 dark:border-teal-400 dark:bg-teal-950/30"
                  : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="rounded bg-[#142B4A] px-2 py-0.5 text-white dark:bg-sky-700">
                  {d.clientNeedCode}
                </span>
                <span className="text-slate-500">{d.cards.length} cards</span>
              </div>
              <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">{d.title}</p>
              <p className="mt-0.5 text-xs text-slate-500">{d.description}</p>
            </button>
          ))}
        </div>

        {/* Active Review Card */}
        <div className="lg:col-span-2">
          {!activeCard ? (
            <EmptyState
              title="No cards in this deck yet"
              description="Click 'Add Card' above to add clinical flashcards to this deck."
            />
          ) : (
            <div className="flex min-h-[320px] flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  Card {cardIndex + 1} of {activeDeck.cards.length}
                </span>
                <span>
                  Interval: {activeCard.intervalDays}d · Ease {activeCard.easeFactor}
                </span>
              </div>

              <div className="my-6 text-center">
                <p className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                  {revealed ? "Clinical Answer" : "Prompt"}
                </p>
                <p className="mt-3 text-lg font-bold leading-relaxed text-slate-900 dark:text-white">
                  {revealed ? activeCard.back : activeCard.front}
                </p>
              </div>

              {!revealed ? (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="mx-auto inline-flex items-center gap-2 rounded-xl bg-[#142B4A] px-6 py-3 text-sm font-bold text-white hover:bg-[#1e3d68] dark:bg-teal-600"
                >
                  <RotateCw className="h-4 w-4" />
                  Reveal Answer
                </button>
              ) : (
                <div className="space-y-2">
                  <p className="text-center text-xs font-semibold text-slate-500">
                    Rate recall quality (SM-2 Scheduler):
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {(
                      [
                        { rating: 0 as Sm2Rating, label: "Again (1d)", cls: "bg-rose-600 hover:bg-rose-700" },
                        { rating: 1 as Sm2Rating, label: "Hard", cls: "bg-amber-600 hover:bg-amber-700" },
                        { rating: 2 as Sm2Rating, label: "Good", cls: "bg-teal-600 hover:bg-teal-700" },
                        { rating: 3 as Sm2Rating, label: "Easy", cls: "bg-emerald-600 hover:bg-emerald-700" },
                      ]
                    ).map((btn) => (
                      <button
                        key={btn.rating}
                        type="button"
                        onClick={() => handleRate(btn.rating)}
                        className={`rounded-xl px-3 py-2.5 text-xs font-bold text-white transition ${btn.cls}`}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
