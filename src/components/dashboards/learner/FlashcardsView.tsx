"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Eye,
  Info,
  Layers,
  Loader2,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { useFlexPageClasp } from "@/lib/contexts/panel/layout/utils/FlexPageClasp";
import { useCurrentSystemUser } from "@/lib/hooks/users/account/current/useCurrentSystemUser";
import { renderSystemSessionHeaders } from "@/lib/services/partial/helper/systemSessionHeaders";
import type { NclexPathway } from "@/lib/auth/learnerAuthorization";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import {
  buildPathwayCuratedDecks,
  classifyFlashcardStatus,
  computeSm2Schedule,
  RecallRating,
  type PathwayFlashcard,
  type PathwayFlashcardDeck,
} from "@/lib/learner/sm2Scheduler";

export interface FlashcardsViewProps {
  pathway: NclexPathway;
}

const RATING_OPTIONS: {
  rating: RecallRating;
  label: string;
  hint: string;
  classes: string;
}[] = [
  {
    rating: RecallRating.Again,
    label: "Again",
    hint: "Could not recall",
    classes: "border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100",
  },
  {
    rating: RecallRating.Hard,
    label: "Hard",
    hint: "Recalled with effort",
    classes: "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100",
  },
  {
    rating: RecallRating.Good,
    label: "Good",
    hint: "Recalled correctly",
    classes: "border-teal-300 bg-teal-50 text-teal-800 hover:bg-teal-100",
  },
  {
    rating: RecallRating.Easy,
    label: "Easy",
    hint: "Confident recall",
    classes: "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100",
  },
];

/**
 * Pathway-scoped SM-2 Spaced-Repetition Flashcards view.
 *
 * Integrity guarantees:
 * - Cards are strictly scoped to NCLEX_RN or NCLEX_PN.
 * - Learners must reveal the answer before rating (cannot mark reviewed prematurely).
 * - Duplicate submissions are prevented via in-flight lock.
 * - Transparently discloses when cross-device backend persistence is not yet enabled
 *   on the hosted Castoline .NET API instead of fabricating persistence.
 */
export function FlashcardsView({ pathway }: FlashcardsViewProps) {
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];
  const { leftWidth, rightWidth, navHeight } = useFlexPageClasp();
  const { user, loading: isUserLoading } = useCurrentSystemUser();

  const [decks, setDecks] = useState<PathwayFlashcardDeck[]>([]);
  const [loading, setLoading] = useState(true);
  const [persistenceSupported, setPersistenceSupported] = useState<boolean>(false);
  const [missingContract, setMissingContract] = useState<string | null>(null);
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setDecks([]);
    setSelectedDeckId(null);
    setCurrentCardIndex(0);
    setAnswerRevealed(false);
    setStatusNotice(null);

    const loadDecks = async () => {
      if (isUserLoading) return;

      if (!user) {
        // Unauthenticated learners can preview curated deck structure, or sign in for BFF access
        const localDecks = buildPathwayCuratedDecks(pathway);
        if (!cancelled) {
          setDecks(localDecks);
          setSelectedDeckId(localDecks[0]?.id ?? null);
          setPersistenceSupported(false);
          setMissingContract("POST /api/castoline/strata/study/flashcards/review");
          setLoading(false);
        }
        return;
      }

      try {
        const res = await fetch(
          `/api/learner/flashcards?pathway=${encodeURIComponent(pathway)}`,
          {
            method: "GET",
            headers: {
              ...renderSystemSessionHeaders(),
            },
            credentials: "include",
          }
        );

        const json = await res.json().catch(() => null);
        if (cancelled) return;

        if (!res.ok) {
          throw new Error(json?.error || "Unable to load flashcards.");
        }

        const loadedDecks = (json?.data?.decks ?? []) as PathwayFlashcardDeck[];
        setDecks(loadedDecks);
        setSelectedDeckId(loadedDecks[0]?.id ?? null);
        setPersistenceSupported(Boolean(json?.persistenceSupported));
        setMissingContract(json?.missingBackendContract ?? null);
      } catch {
        if (!cancelled) {
          const fallbackDecks = buildPathwayCuratedDecks(pathway);
          setDecks(fallbackDecks);
          setSelectedDeckId(fallbackDecks[0]?.id ?? null);
          setPersistenceSupported(false);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadDecks();
    return () => {
      cancelled = true;
    };
  }, [pathway, user, isUserLoading]);

  const activeDeck = useMemo(
    () => decks.find((d) => d.id === selectedDeckId) ?? decks[0] ?? null,
    [decks, selectedDeckId]
  );

  const deckCounts = useMemo(() => {
    const cards = activeDeck?.cards ?? [];
    const now = new Date();
    let newCount = 0;
    let dueCount = 0;
    let reviewedCount = 0;
    for (const c of cards) {
      const s = classifyFlashcardStatus(c, now);
      if (s === "new") newCount += 1;
      else if (s === "due") dueCount += 1;
      else reviewedCount += 1;
    }
    return { newCount, dueCount, reviewedCount, total: cards.length };
  }, [activeDeck]);

  const currentCard: PathwayFlashcard | null =
    activeDeck?.cards[currentCardIndex] ?? null;

  const handleSelectDeck = (deckId: string) => {
    setSelectedDeckId(deckId);
    setCurrentCardIndex(0);
    setAnswerRevealed(false);
    setStatusNotice(null);
  };

  const handleRateCard = async (rating: RecallRating) => {
    if (!activeDeck || !currentCard || !answerRevealed || submitting) return;
    setSubmitting(true);
    setStatusNotice(null);

    try {
      const now = new Date();
      const schedule = computeSm2Schedule(
        rating,
        currentCard.intervalDays,
        currentCard.easeFactor,
        currentCard.repetitionCount,
        now
      );

      // Update in-session SM-2 schedule deterministically
      setDecks((prev) =>
        prev.map((deck) => {
          if (deck.id !== activeDeck.id) return deck;
          return {
            ...deck,
            cards: deck.cards.map((card) =>
              card.id === currentCard.id
                ? {
                    ...card,
                    intervalDays: schedule.intervalDays,
                    easeFactor: schedule.easeFactor,
                    repetitionCount: schedule.repetitionCount,
                    dueAt: schedule.nextDueAt,
                    lastReviewedAt: now.toISOString(),
                  }
                : card
            ),
          };
        })
      );

      setStatusNotice(
        `Scheduled via SM-2: next review in ${schedule.intervalDays} day${schedule.intervalDays === 1 ? "" : "s"} (Ease ${schedule.easeFactor.toFixed(2)}). Session-only until backend persistence is enabled.`
      );

      setAnswerRevealed(false);
      setCurrentCardIndex((idx) =>
        idx + 1 < activeDeck.cards.length ? idx + 1 : 0
      );
    } finally {
      setSubmitting(false);
    }
  };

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
      data-pathway={pathway}
    >
      <div className="mx-auto max-w-[100rem] p-3 md:p-5 space-y-5">
        {/* Header */}
        <div
          className={`rounded-2xl bg-gradient-to-br ${profile.accentGradient} p-5 text-white shadow-md`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/dashboards/${profile.dashboardSlug}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-bold text-white hover:bg-white/25 transition"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Dashboard
                </Link>
                <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${profile.badgeClasses}`}>
                  <ShieldCheck className="h-3 w-3" />
                  {profile.displayName} SM-2 Flashcards
                </span>
              </div>
              <h1 className="mt-2 text-xl md:text-2xl font-black">
                {profile.displayName} Spaced-Repetition Flashcards
              </h1>
              <p className="mt-1 max-w-2xl text-xs md:text-sm text-white/85">
                Active-recall decks generated verbatim from PrepFord educator-reviewed study guides using the verified PrepFord SM-2 algorithm.
              </p>
            </div>

            <Link
              href={`/dashboards/${profile.dashboardSlug}/vista/study/hub`}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-slate-900 shadow hover:bg-slate-100 transition"
            >
              <BookOpen className="h-4 w-4 text-teal-600" />
              Open Study Hub
            </Link>
          </div>
        </div>

        {/* Honest Persistence Notice */}
        {!persistenceSupported && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-extrabold">In-Session SM-2 Mode (Backend Persistence Pending)</p>
              <p className="mt-0.5">
                SM-2 scheduling runs deterministically during your active study session, but cross-device review persistence requires the hosted Castoline .NET endpoint{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
                  {missingContract ?? "POST /api/castoline/strata/study/flashcards/review"}
                </code>
                , which is not yet deployed.
              </p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
            Loading {profile.displayName} flashcard decks…
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Deck Selector */}
            <aside className="lg:col-span-4 space-y-2.5">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold">
                  <Layers className="h-4 w-4 text-teal-600" />
                  {profile.displayName} Decks ({decks.length})
                </h2>
                <div className="max-h-[540px] space-y-2 overflow-y-auto pr-1">
                  {decks.map((deck) => {
                    const isSelected = activeDeck?.id === deck.id;
                    return (
                      <button
                        key={deck.id}
                        type="button"
                        onClick={() => handleSelectDeck(deck.id)}
                        className={`w-full rounded-xl border p-3 text-left transition ${
                          isSelected
                            ? "border-teal-600 bg-teal-50/70"
                            : "border-slate-200 bg-slate-50/50 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-900">
                            {deck.subjectTitle}
                          </span>
                          <span className="shrink-0 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                            {deck.cards.length} cards
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {deck.categoryTitle} · {deck.difficulty}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>

            {/* Active Study Stage */}
            <section className="lg:col-span-8 space-y-4">
              {activeDeck && currentCard ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6 text-slate-900 shadow-sm space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wide text-teal-700">
                        {activeDeck.categoryTitle}
                      </p>
                      <h2 className="text-base md:text-lg font-black text-slate-900">
                        {activeDeck.name}
                      </h2>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-bold">
                      <span className="rounded-full bg-blue-100 px-2.5 py-1 text-blue-800">
                        New: {deckCounts.newCount}
                      </span>
                      <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-800">
                        Due: {deckCounts.dueCount}
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-800">
                        Reviewed: {deckCounts.reviewedCount}
                      </span>
                    </div>
                  </div>

                  {/* Card Face */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 min-h-[220px] flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                        <span>
                          Card {currentCardIndex + 1} of {activeDeck.cards.length}
                        </span>
                        <span>
                          Reps: {currentCard.repetitionCount} · Ease:{" "}
                          {currentCard.easeFactor.toFixed(2)}
                        </span>
                      </div>
                      <p className="mt-4 text-base md:text-lg font-extrabold text-slate-900 leading-snug">
                        {currentCard.front}
                      </p>
                    </div>

                    {answerRevealed ? (
                      <div className="mt-6 rounded-xl border border-teal-200 bg-white p-4">
                        <p className="text-[10px] font-extrabold uppercase tracking-wide text-teal-700">
                          Clinical Answer
                        </p>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                          {currentCard.back}
                        </p>
                      </div>
                    ) : (
                      <div className="mt-6 flex justify-center">
                        <button
                          type="button"
                          onClick={() => setAnswerRevealed(true)}
                          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-2.5 text-xs font-extrabold text-white shadow hover:bg-slate-800 transition"
                        >
                          <Eye className="h-4 w-4" />
                          Reveal Answer
                        </button>
                      </div>
                    )}
                  </div>

                  {/* SM-2 Rating Controls — Enabled ONLY after Answer Reveal */}
                  <div>
                    <p className="mb-2 text-xs font-bold text-slate-600">
                      {answerRevealed
                        ? "Rate your recall to compute the next SM-2 review interval:"
                        : "Reveal the answer before rating your recall."}
                    </p>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {RATING_OPTIONS.map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          disabled={!answerRevealed || submitting}
                          onClick={() => handleRateCard(opt.rating)}
                          className={`rounded-xl border px-3 py-2.5 text-center transition disabled:cursor-not-allowed disabled:opacity-40 ${opt.classes}`}
                        >
                          <span className="block text-xs font-black">{opt.label}</span>
                          <span className="block text-[10px] opacity-80">{opt.hint}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {statusNotice && (
                    <div
                      role="status"
                      className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-semibold text-teal-900"
                    >
                      {statusNotice}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentCardIndex(0);
                        setAnswerRevealed(false);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restart Deck Order
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAnswerRevealed(false);
                        setCurrentCardIndex((idx) =>
                          idx + 1 < activeDeck.cards.length ? idx + 1 : 0
                        );
                      }}
                      className="text-xs font-bold text-teal-700 hover:underline"
                    >
                      Skip to Next Card →
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                  No flashcards available for this deck.
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
