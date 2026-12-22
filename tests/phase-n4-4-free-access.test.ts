import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";

import {
  FREE_ACCESS_QUESTION_LIMIT,
  capFreeAccessQuestions,
  evaluateFreeAccessExamState,
  getFreeAccessStorageKey,
  getFreeAccessSubscriptionHref,
  normalizeLearnerKey,
  readClientFreeAllowance,
  reconcileFreeAllowance,
  recordFreeAccessQuestionAttempt,
} from "../src/lib/learner/freeAccessEntitlement";
import {
  NCLEX_RN_CONFIG,
  NCLEX_PN_CONFIG,
  filterNclexCatalogueRecords,
  reconcileFilteredPagination,
} from "../src/lib/config/nclexProgramIdentity";
import { GET as getExams } from "../src/app/api/nexus/strata/assessment/exam/route";

const ROOT = path.resolve(__dirname, "..");

function readSource(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

function installMockLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => {
      store.clear();
    },
  };
  (globalThis as unknown as { window?: { localStorage: typeof mockStorage } }).window = {
    localStorage: mockStorage,
  };
  return store;
}

test("N44-FREE-01: Free allowance initializes, persists across navigation/exams/modes, and never double-counts", () => {
  installMockLocalStorage();
  const learner = normalizeLearnerKey({ guidId: "Learner-GUID-123", id: 42 });
  assert.equal(learner, "learner-guid-123");

  const init = readClientFreeAllowance("NCLEX_RN", learner);
  assert.equal(init.limit, 10);
  assert.equal(init.used, 0);
  assert.equal(init.remaining, 10);
  assert.equal(init.exhausted, false);

  // Record 3 distinct question attempts across two different exams
  recordFreeAccessQuestionAttempt("NCLEX_RN", learner, "exam-a:101");
  recordFreeAccessQuestionAttempt("NCLEX_RN", learner, "exam-a:102");
  // Repeat submission of same question must not double-count
  const afterRepeat = recordFreeAccessQuestionAttempt("NCLEX_RN", learner, "exam-a:102");
  assert.equal(afterRepeat.used, 2);
  assert.equal(afterRepeat.remaining, 8);

  // Switching to exam-b continues from 2 used (no reset)
  const afterExamB = recordFreeAccessQuestionAttempt("NCLEX_RN", learner, "exam-b:201");
  assert.equal(afterExamB.used, 3);
  assert.equal(afterExamB.remaining, 7);

  // PN allowance remains completely isolated from RN
  const pnState = readClientFreeAllowance("NCLEX_PN", learner);
  assert.equal(pnState.used, 0);
  assert.equal(pnState.remaining, 10);
  assert.notEqual(
    getFreeAccessStorageKey("NCLEX_RN", learner),
    getFreeAccessStorageKey("NCLEX_PN", learner)
  );
});

test("N44-FREE-02: Reaching 10 questions exhausts allowance and caps remaining questions to 0", () => {
  installMockLocalStorage();
  const learner = "learner-exhaust";
  for (let i = 1; i <= 12; i++) {
    recordFreeAccessQuestionAttempt("NCLEX_PN", learner, `exam-pn:${i}`);
  }
  const state = readClientFreeAllowance("NCLEX_PN", learner);
  assert.equal(state.used, FREE_ACCESS_QUESTION_LIMIT);
  assert.equal(state.remaining, 0);
  assert.equal(state.exhausted, true);

  const reconciled = reconcileFreeAllowance(null, state);
  const questions = Array.from({ length: 30 }, (_, idx) => ({ id: idx + 1 }));
  assert.equal(capFreeAccessQuestions(questions, false, false, reconciled).length, 0);
  // Subscribed learners are never capped even if client state is exhausted
  assert.equal(capFreeAccessQuestions(questions, true, false, reconciled).length, 30);
});

test("N44-FREE-03: Subscription loading state prevents premature free classification and backend allowance is authoritative", () => {
  const loadingState = evaluateFreeAccessExamState({
    isPublicAccess: false,
    hasFullAccess: false,
    subscriptionLoading: true,
    rawQuestionCount: 50,
    restrictedQuestionCount: 50,
    backendAllowance: null,
  });
  assert.equal(loadingState.status, "subscription_loading");
  assert.equal(loadingState.isFreeAccessMode, false);
  assert.equal(loadingState.canAttemptQuestions, true);

  const backendAuth = reconcileFreeAllowance(
    { limit: 10, used: 9, remaining: 1, exhausted: false, scope: "backend" },
    {
      pathway: "NCLEX_RN",
      learnerKey: "u1",
      limit: 10,
      used: 0,
      remaining: 10,
      exhausted: false,
      recordedQuestionKeys: [],
      updatedAt: new Date().toISOString(),
    }
  );
  assert.equal(backendAuth?.remaining, 1);
  assert.equal(backendAuth?.scope, "backend");
});

test("N44-FREE-04: Pathway-specific subscription destinations never cross RN/PN boundaries", () => {
  assert.equal(
    getFreeAccessSubscriptionHref("NCLEX_RN"),
    "/dashboards/nclex-rn/vista/subscriptions/items"
  );
  assert.equal(
    getFreeAccessSubscriptionHref("NCLEX_PN"),
    "/dashboards/nclex-pn/vista/subscriptions/items"
  );
});

test("N44-ISO-01: Nominal exam BFF route and catalogue filter exclude opposite-pathway records and reconcile pagination", async () => {
  const originalFetch = globalThis.fetch;
  try {
    // Invalid pathway on nominal fetch returns 400
    const badReq = new NextRequest(
      "http://localhost:3000/api/nexus/strata/assessment/exam?fetchtype=nominal&pathway=HESI_A2"
    );
    const badRes = await getExams(badReq);
    assert.equal(badRes.status, 400);

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          success: true,
          data: {
            items: [
              { id: 1, title: "NCLEX RN Exam 1", assessmentGuidId: NCLEX_RN_CONFIG.assessmentGuidId },
              { id: 2, title: "NCLEX PN Exam 1", assessmentGuidId: NCLEX_PN_CONFIG.assessmentGuidId },
              { id: 3, title: "NCLEX PN Mislabeled", assessmentGuidId: NCLEX_RN_CONFIG.assessmentGuidId },
            ],
            skewTotal: 3,
            skewTotalPages: 1,
            skewPerPage: 12,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )) as typeof fetch;

    const rnReq = new NextRequest(
      `http://localhost:3000/api/nexus/strata/assessment/exam?fetchtype=nominal&identifier=${NCLEX_RN_CONFIG.assessmentGuidId}`
    );
    const rnRes = await getExams(rnReq);
    assert.equal(rnRes.status, 200);
    const rnJson = (await rnRes.json()) as { data: { items: Array<{ id: number }>; skewTotal: number } };
    assert.deepEqual(rnJson.data.items.map((i) => i.id), [1]);
    assert.equal(rnJson.data.skewTotal, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }

  // Unit check for filterNclexCatalogueRecords + reconcileFilteredPagination
  const filtered = filterNclexCatalogueRecords(
    [
      { id: 1, name: "RN Adult Health", courseGuidId: NCLEX_RN_CONFIG.primaryCourseGuidId },
      { id: 2, name: "NCLEX PN Adult Health", courseGuidId: NCLEX_RN_CONFIG.primaryCourseGuidId },
      { id: 3, name: "Ambiguous Subject" },
    ],
    { pathway: "NCLEX_RN", kind: "subject" }
  );
  assert.deepEqual(filtered.map((x) => x.id), [1]);
  const pageInfo = reconcileFilteredPagination({
    beforeCount: 3,
    afterCount: 1,
    skewTotal: 25,
    skewTotalPages: 3,
    perPage: 12,
  });
  assert.equal(pageInfo.skewTotal, 23);
  assert.equal(pageInfo.skewTotalPages, 2);
});

test("N44-UI-01: All 16 RN and PN live exam layouts integrate usePathwayFreeAccessExam, FreeAccessBanner, and FreeAccessExhaustedCard", () => {
  const layouts = ["generic", "atlas", "cascade", "classic", "glacial", "orbit", "pulse", "zen"];
  for (const slug of ["nclex-rn", "nclex-pn"]) {
    for (const layout of layouts) {
      const src = readSource(`src/app/web/(livexams)/${slug}/vista/exam/(layout)/${layout}/page.tsx`);
      assert.ok(src.includes("usePathwayFreeAccessExam"), `${slug}/${layout} should use usePathwayFreeAccessExam`);
      assert.ok(src.includes("FreeAccessBanner"), `${slug}/${layout} should render FreeAccessBanner`);
      assert.ok(src.includes("FreeAccessExhaustedCard"), `${slug}/${layout} should render FreeAccessExhaustedCard`);
    }
  }
});
