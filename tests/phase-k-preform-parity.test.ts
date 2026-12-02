import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  DevFixtureProvider,
  applySm2Rating,
  computeReadinessTier,
  selectNextSimulatedCatQuestion,
} from "../src/lib/frontend-data/devFixtureProvider";
import {
  DEV_PROMO_CODES,
  getFrontendDataService,
  pathwayFromSlug,
  slugFromPathway,
} from "../src/lib/frontend-data/service";

const ROOT = path.resolve(process.cwd());

test("Phase K Parity (DATA-01): DevFixtureProvider isolates NCLEX-RN and NCLEX-PN datasets", async () => {
  const provider = new DevFixtureProvider();
  assert.equal(provider.isSimulated, true);

  const [rnCourses, pnCourses, rnQuestions, pnQuestions, rnResources, pnResources] =
    await Promise.all([
      provider.listCourses("NCLEX_RN"),
      provider.listCourses("NCLEX_PN"),
      provider.listQuestions("NCLEX_RN"),
      provider.listQuestions("NCLEX_PN"),
      provider.listStudyResources("NCLEX_RN"),
      provider.listStudyResources("NCLEX_PN"),
    ]);

  assert.ok(rnCourses.length > 0 && rnCourses.every((c) => c.pathway === "NCLEX_RN"));
  assert.ok(pnCourses.length > 0 && pnCourses.every((c) => c.pathway === "NCLEX_PN"));
  assert.ok(rnQuestions.length >= 6 && rnQuestions.every((q) => q.pathway === "NCLEX_RN"));
  assert.ok(pnQuestions.length >= 6 && pnQuestions.every((q) => q.pathway === "NCLEX_PN"));
  assert.ok(rnResources.length >= 3 && rnResources.every((r) => r.pathway === "NCLEX_RN"));
  assert.ok(pnResources.length >= 3 && pnResources.every((r) => r.pathway === "NCLEX_PN"));

  assert.equal(pathwayFromSlug("nclex-rn"), "NCLEX_RN");
  assert.equal(pathwayFromSlug("nclex-pn"), "NCLEX_PN");
  assert.equal(slugFromPathway("NCLEX_RN"), "nclex-rn");
  assert.equal(slugFromPathway("NCLEX_PN"), "nclex-pn");
  assert.ok(getFrontendDataService().isSimulated);
});

test("Phase K Parity (RAT-01): Readiness Assessment 4-tier thresholds match PREform", () => {
  assert.equal(computeReadinessTier(100), "Very High");
  assert.equal(computeReadinessTier(75), "Very High");
  assert.equal(computeReadinessTier(74), "High");
  assert.equal(computeReadinessTier(65), "High");
  assert.equal(computeReadinessTier(64), "Borderline");
  assert.equal(computeReadinessTier(55), "Borderline");
  assert.equal(computeReadinessTier(54), "Low");
  assert.equal(computeReadinessTier(0), "Low");
});

test("Phase K Parity (CAT-01): Simulated CAT difficulty stepping advances on correct and steps down on incorrect", async () => {
  const provider = new DevFixtureProvider();
  const pool = await provider.listQuestions("NCLEX_RN");

  const step1 = selectNextSimulatedCatQuestion(pool, new Set(), null, "moderate");
  assert.ok(step1.question);

  const asked = new Set([step1.question.id]);
  const stepUp = selectNextSimulatedCatQuestion(pool, asked, true, "moderate");
  assert.ok(stepUp.question);
  assert.equal(stepUp.nextDifficulty, "hard");

  const stepDown = selectNextSimulatedCatQuestion(pool, asked, false, "moderate");
  assert.ok(stepDown.question);
  assert.equal(stepDown.nextDifficulty, "easy");
});

test("Phase K Parity (SM2-01): SM-2 flashcard scheduler updates interval and repetitions cleanly", () => {
  const baseCard = {
    id: "c1",
    deckId: "d1",
    front: "Front",
    back: "Back",
    clientNeedCode: "PHA",
    easeFactor: 2.5,
    intervalDays: 1,
    repetitions: 0,
    dueAt: new Date().toISOString(),
  };

  const good1 = applySm2Rating(baseCard, 2);
  assert.equal(good1.repetitions, 1);
  assert.equal(good1.intervalDays, 1);

  const good2 = applySm2Rating(good1, 2);
  assert.equal(good2.repetitions, 2);
  assert.equal(good2.intervalDays, 6);

  const again = applySm2Rating(good2, 0);
  assert.equal(again.repetitions, 0);
  assert.equal(again.intervalDays, 1);
});

test("Phase K Parity (CRUD-01): End-to-end dev provider mutations work across Notes, Flashcards, Admin, and Support", async () => {
  const provider = new DevFixtureProvider();

  // Role switching
  const pnUser = await provider.signInAsDevRole("learner_pn");
  assert.equal(pnUser.pathway, "NCLEX_PN");
  assert.equal(pnUser.isDevSimulated, true);

  // Notes CRUD
  const createdNote = await provider.saveNote({
    pathway: "NCLEX_PN",
    title: "Test Bedside Note",
    content: "Check apical pulse for 60s before digoxin.",
  });
  assert.ok(createdNote.id.startsWith("note-"));
  await provider.deleteNote(createdNote.id);

  // Flashcard Deck & Card
  const deck = await provider.createFlashcardDeck({
    pathway: "NCLEX_PN",
    title: "PN Custom Deck",
    description: "Test deck",
    clientNeedCode: "COC",
  });
  const card = await provider.addFlashcard(deck.id, {
    front: "Hold digoxin when?",
    back: "Apical pulse < 60 bpm",
    clientNeedCode: "PHT",
  });
  const reviewed = await provider.reviewFlashcard(deck.id, card.id, 3);
  assert.equal(reviewed.repetitions, 1);

  // Admin Question Creation
  const newQ = await provider.createQuestion({
    pathway: "NCLEX_RN",
    format: "single-choice",
    clientNeedCode: "MOC",
    subjectId: "subj-rn-moc",
    difficulty: "moderate",
    stem: "Test Admin Question Stem",
    options: [
      { id: "a", label: "A", text: "Correct option" },
      { id: "b", label: "B", text: "Distractor" },
    ],
    correctOptionIds: ["a"],
    rationale: "Test rationale",
    clinicalTakeaway: "Test takeaway",
  });
  assert.ok(newQ.id.startsWith("q-custom-"));

  // Support ticket & promo codes
  const ticket = await provider.submitSupportTicket({
    subject: "Test Ticket",
    category: "feedback",
    message: "Testing dev support submission workflow.",
  });
  assert.equal(ticket.status, "submitted_dev_simulation");
  assert.ok(DEV_PROMO_CODES.FUTURENURSE.percentOff > 0);
});

test("Phase K Parity (ROUTES-01): All RN, PN, and Admin Phase K routes exist with zero external backend URLs", () => {
  const requiredRoutes = [
    "src/app/dashboards/nclex-rn/vista/assessment/cat/page.tsx",
    "src/app/dashboards/nclex-pn/vista/assessment/cat/page.tsx",
    "src/app/dashboards/nclex-rn/vista/assessment/rat/page.tsx",
    "src/app/dashboards/nclex-pn/vista/assessment/rat/page.tsx",
    "src/app/dashboards/nclex-rn/vista/assessment/standalone/page.tsx",
    "src/app/dashboards/nclex-pn/vista/assessment/standalone/page.tsx",
    "src/app/dashboards/nclex-rn/vista/client-needs/page.tsx",
    "src/app/dashboards/nclex-pn/vista/client-needs/page.tsx",
    "src/app/dashboards/nclex-rn/vista/performance/page.tsx",
    "src/app/dashboards/nclex-pn/vista/performance/page.tsx",
    "src/app/dashboards/nclex-rn/vista/study/hub/page.tsx",
    "src/app/dashboards/nclex-pn/vista/study/hub/page.tsx",
    "src/app/dashboards/nclex-rn/vista/study/flashcards/page.tsx",
    "src/app/dashboards/nclex-pn/vista/study/flashcards/page.tsx",
    "src/app/dashboards/nclex-rn/vista/study/notes/page.tsx",
    "src/app/dashboards/nclex-pn/vista/study/notes/page.tsx",
    "src/app/dashboards/nclex-rn/vista/study/bookmarks/page.tsx",
    "src/app/dashboards/nclex-pn/vista/study/bookmarks/page.tsx",
    "src/app/dashboards/nclex-rn/vista/study/videos/page.tsx",
    "src/app/dashboards/nclex-pn/vista/study/videos/page.tsx",
    "src/app/dashboards/nclex-rn/vista/subscriptions/page.tsx",
    "src/app/dashboards/nclex-pn/vista/subscriptions/page.tsx",
    "src/app/dashboards/nclex-rn/vista/profile/page.tsx",
    "src/app/dashboards/nclex-pn/vista/profile/page.tsx",
    "src/app/dashboards/nclex-rn/vista/support/page.tsx",
    "src/app/dashboards/nclex-pn/vista/support/page.tsx",
    "src/app/dashboards/admin/page.tsx",
  ];

  for (const rel of requiredRoutes) {
    const abs = path.join(ROOT, rel);
    assert.ok(fs.existsSync(abs), `Missing required route: ${rel}`);
    const content = fs.readFileSync(abs, "utf8");
    assert.ok(
      !content.includes("explicitbackend.com"),
      `Route ${rel} must not reference explicitbackend.com`
    );
  }
});
