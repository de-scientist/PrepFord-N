/**
 * PrepFord SM-2 Spaced-Repetition Scheduler & Curated Flashcard Deck Builder
 *
 * Algorithm faithfully matches the established PrepFord SM-2 specification
 * (reference: PREform/apps/api/Services/SpacedRepetitionService.cs):
 * - RecallRating: Again = 0, Hard = 1, Good = 2, Easy = 3
 * - EaseFactor clamped to [1.30, 3.00] (initial default: 2.50)
 * - IntervalDays clamped to [1, 730] (whole days)
 * - Again: repetition resets to 0, ease -= 0.20 (min 1.30), interval = 1
 * - Hard: ease -= 0.15 (min 1.30), repetition = max(1, rep), interval = max(1, round(max(interval, 1) * 1.2))
 * - Good: repetition += 1; rep 1 -> 1 day, rep 2 -> 6 days, rep >= 3 -> max(interval + 1, round(interval * ease))
 * - Easy: repetition += 1, ease = min(3.00, ease + 0.15); base = rep 1 ? 3 : rep 2 ? 6 : max(interval + 1, round(interval * ease)); interval = max(2, round(base * 1.3))
 */

import type { NclexPathway } from "@/lib/auth/learnerAuthorization";
import { STUDY_GUIDE_CATEGORIES, type StudyGuideSubject } from "@/lib/study-guide-data";

export enum RecallRating {
  Again = 0,
  Hard = 1,
  Good = 2,
  Easy = 3,
}

export interface Sm2CardState {
  intervalDays: number;
  easeFactor: number;
  repetitionCount: number;
  dueAt: string | null;
  lastReviewedAt: string | null;
}

export interface Sm2ScheduleUpdate {
  intervalDays: number;
  easeFactor: number;
  repetitionCount: number;
  nextDueAt: string;
}

export interface PathwayFlashcard {
  id: string;
  deckId: string;
  pathway: NclexPathway;
  categorySlug: string;
  categoryTitle: string;
  subjectSlug: string;
  subjectTitle: string;
  front: string;
  back: string;
  sourceType: "curated_guide";
  intervalDays: number;
  easeFactor: number;
  repetitionCount: number;
  dueAt: string | null;
  lastReviewedAt: string | null;
}

export interface PathwayFlashcardDeck {
  id: string;
  pathway: NclexPathway;
  name: string;
  categorySlug: string;
  categoryTitle: string;
  subjectSlug: string;
  subjectTitle: string;
  difficulty: StudyGuideSubject["difficulty"];
  cards: PathwayFlashcard[];
}

export const SM2_MIN_EASE = 1.3;
export const SM2_MAX_EASE = 3.0;
export const SM2_DEFAULT_EASE = 2.5;
export const SM2_MAX_INTERVAL_DAYS = 365 * 2;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundHalfToEvenOrNearest(value: number): number {
  return Math.round(value);
}

/**
 * Pure deterministic SM-2 scheduling function matching SpacedRepetitionService.Schedule.
 */
export function computeSm2Schedule(
  rating: RecallRating,
  previousIntervalDays: number,
  previousEaseFactor: number,
  previousRepetitionCount: number,
  reviewTimeUtc: Date = new Date()
): Sm2ScheduleUpdate {
  let ease = clamp(
    Number.isFinite(previousEaseFactor) ? previousEaseFactor : SM2_DEFAULT_EASE,
    SM2_MIN_EASE,
    SM2_MAX_EASE
  );
  let interval = Math.max(0, Math.floor(previousIntervalDays || 0));
  let repetition = Math.max(0, Math.floor(previousRepetitionCount || 0));

  switch (rating) {
    case RecallRating.Again:
      repetition = 0;
      ease = Math.max(SM2_MIN_EASE, Number((ease - 0.2).toFixed(4)));
      interval = 1;
      break;

    case RecallRating.Hard:
      ease = Math.max(SM2_MIN_EASE, Number((ease - 0.15).toFixed(4)));
      repetition = Math.max(1, repetition);
      interval = Math.max(1, roundHalfToEvenOrNearest(Math.max(interval, 1) * 1.2));
      break;

    case RecallRating.Good:
      repetition += 1;
      if (repetition === 1) {
        interval = 1;
      } else if (repetition === 2) {
        interval = 6;
      } else {
        interval = Math.max(interval + 1, roundHalfToEvenOrNearest(interval * ease));
      }
      break;

    case RecallRating.Easy: {
      repetition += 1;
      ease = Math.min(SM2_MAX_EASE, Number((ease + 0.15).toFixed(4)));
      const baseInterval =
        repetition === 1
          ? 3
          : repetition === 2
            ? 6
            : Math.max(interval + 1, roundHalfToEvenOrNearest(interval * ease));
      interval = Math.max(2, roundHalfToEvenOrNearest(baseInterval * 1.3));
      break;
    }

    default:
      throw new Error(`Unsupported recall rating: ${String(rating)}`);
  }

  interval = clamp(interval, 1, SM2_MAX_INTERVAL_DAYS);
  const nextDue = new Date(reviewTimeUtc.getTime() + interval * 24 * 60 * 60 * 1000);

  return {
    intervalDays: interval,
    easeFactor: Number(ease.toFixed(2)),
    repetitionCount: repetition,
    nextDueAt: nextDue.toISOString(),
  };
}

/**
 * Classifies a card into "new", "due", or "reviewed" (scheduled in the future).
 */
export function classifyFlashcardStatus(
  card: Pick<Sm2CardState, "lastReviewedAt" | "dueAt">,
  now: Date = new Date()
): "new" | "due" | "reviewed" {
  if (!card.lastReviewedAt) return "new";
  if (!card.dueAt) return "due";
  const dueMs = new Date(card.dueAt).getTime();
  if (Number.isNaN(dueMs)) return "due";
  return dueMs <= now.getTime() ? "due" : "reviewed";
}

/**
 * Selects cards eligible for review right now (new or due), strictly scoped to the requested pathway.
 */
export function selectDueFlashcards(
  cards: PathwayFlashcard[],
  pathway: NclexPathway,
  now: Date = new Date()
): PathwayFlashcard[] {
  return cards.filter((card) => {
    if (card.pathway !== pathway) return false;
    const status = classifyFlashcardStatus(card, now);
    return status === "new" || status === "due";
  });
}

/**
 * Builds pathway-scoped curated study-guide flashcard decks directly from PrepFord's
 * educator-reviewed STUDY_GUIDE_CATEGORIES (verbatim takeaways and clinical alerts).
 * RN and PN decks carry distinct pathway IDs so review states never mix across pathways.
 */
export function buildPathwayCuratedDecks(pathway: NclexPathway): PathwayFlashcardDeck[] {
  const pathwaySlug = pathway === "NCLEX_RN" ? "nclex-rn" : "nclex-pn";
  const decks: PathwayFlashcardDeck[] = [];

  for (const category of STUDY_GUIDE_CATEGORIES) {
    for (const subject of category.subjects) {
      const deckId = `${pathwaySlug}:${subject.slug}`;
      const cards: PathwayFlashcard[] = [];
      let cardIndex = 0;

      const totalTakeaways = subject.clinicalKeyTakeaways.length;
      subject.clinicalKeyTakeaways.forEach((takeaway, idx) => {
        cardIndex += 1;
        cards.push({
          id: `${deckId}:card-${cardIndex}`,
          deckId,
          pathway,
          categorySlug: category.slug,
          categoryTitle: category.title,
          subjectSlug: subject.slug,
          subjectTitle: subject.title,
          front:
            totalTakeaways === 1
              ? `[${pathway === "NCLEX_RN" ? "NCLEX-RN" : "NCLEX-PN"}] State the key clinical takeaway for ${subject.title}.`
              : `[${pathway === "NCLEX_RN" ? "NCLEX-RN" : "NCLEX-PN"}] Recall key clinical takeaway ${idx + 1} of ${totalTakeaways} for ${subject.title}.`,
          back: takeaway,
          sourceType: "curated_guide",
          intervalDays: 0,
          easeFactor: SM2_DEFAULT_EASE,
          repetitionCount: 0,
          dueAt: null,
          lastReviewedAt: null,
        });
      });

      for (const section of subject.sections) {
        cardIndex += 1;
        if (section.clinicalAlert) {
          cards.push({
            id: `${deckId}:card-${cardIndex}`,
            deckId,
            pathway,
            categorySlug: category.slug,
            categoryTitle: category.title,
            subjectSlug: subject.slug,
            subjectTitle: subject.title,
            front: `[${pathway === "NCLEX_RN" ? "NCLEX-RN" : "NCLEX-PN"}] What does the clinical alert "${section.clinicalAlert.title}" require you to remember?`,
            back: section.clinicalAlert.text,
            sourceType: "curated_guide",
            intervalDays: 0,
            easeFactor: SM2_DEFAULT_EASE,
            repetitionCount: 0,
            dueAt: null,
            lastReviewedAt: null,
          });
        } else {
          cards.push({
            id: `${deckId}:card-${cardIndex}`,
            deckId,
            pathway,
            categorySlug: category.slug,
            categoryTitle: category.title,
            subjectSlug: subject.slug,
            subjectTitle: subject.title,
            front: `[${pathway === "NCLEX_RN" ? "NCLEX-RN" : "NCLEX-PN"}] Core teaching point — ${section.heading}: what are the exam-relevant facts?`,
            back: section.body,
            sourceType: "curated_guide",
            intervalDays: 0,
            easeFactor: SM2_DEFAULT_EASE,
            repetitionCount: 0,
            dueAt: null,
            lastReviewedAt: null,
          });
        }
      }

      decks.push({
        id: deckId,
        pathway,
        name: `${subject.title} (${pathway === "NCLEX_RN" ? "RN" : "PN"})`,
        categorySlug: category.slug,
        categoryTitle: category.title,
        subjectSlug: subject.slug,
        subjectTitle: subject.title,
        difficulty: subject.difficulty,
        cards,
      });
    }
  }

  return decks;
}
