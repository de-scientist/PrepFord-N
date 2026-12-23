import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  FREE_ACCESS_QUESTION_LIMIT,
  capFreeAccessQuestions,
  evaluateFreeAccessExamState,
  getFreeAccessStorageKey,
  normalizeLearnerKey,
  readClientFreeAllowance,
  recordFreeAccessQuestionAttempt,
} from "../src/lib/learner/freeAccessEntitlement";
import {
  filterRecordsByLearnerPathway,
  matchRecordOwner,
  stripClientIdentityParams,
  validateNclexPathwayParam,
} from "../src/lib/auth/learnerAuthorization";
import {
  stripAnswerKeysFromExamSession,
  validateUpsertPayloadIntegrity,
} from "../src/lib/security/assessmentIntegrity";
import {
  BackendTransportUnavailableError,
  fetchWithBackendRetry,
  isRedirectResponse,
} from "../src/lib/config/backendTransport";
import { buildGroundedLearningContext } from "../src/lib/ai/contextBuilder";

const ROOT = process.cwd();

function readSource(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
    removeItem(key: string) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
    get length() {
      return store.size;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
  } as Storage;
}

test("N411-A: QA harness uses env-driven credentials without hardcoded secrets or login bypass", () => {
  const browserQaSrc = readSource("tests/browser-qa.spec.ts");
  assert.ok(browserQaSrc.includes("PREPFORD_QA_RN_EMAIL"));
  assert.ok(browserQaSrc.includes("PREPFORD_QA_RN_PASSWORD"));
  assert.ok(browserQaSrc.includes("PREPFORD_QA_PN_EMAIL"));
  assert.ok(browserQaSrc.includes("PREPFORD_QA_PN_PASSWORD"));
  assert.ok(
    !browserQaSrc.includes("admin@") && !browserQaSrc.includes("password123"),
    "QA harness must never hardcode credentials"
  );
});

test("N411-B: Pathway validation, client identity param stripping, and cross-learner filtering", () => {
  const rnCheck = validateNclexPathwayParam("NCLEX_RN", { required: true });
  assert.equal(rnCheck.valid, true);
  assert.equal(rnCheck.pathway, "NCLEX_RN");

  const pnCheck = validateNclexPathwayParam("nclex-pn", { required: true });
  assert.equal(pnCheck.valid, true);
  assert.equal(pnCheck.pathway, "NCLEX_PN");

  const invalidCheck = validateNclexPathwayParam("ATI_TEAS", { required: true });
  assert.equal(invalidCheck.valid, false);
  assert.equal(invalidCheck.response?.status, 403);

  const params = new URLSearchParams(
    "fetchtype=relative&userId=999&userGuidId=other&email=spoof@example.com&page=1"
  );
  stripClientIdentityParams(params);
  assert.equal(params.has("userId"), false);
  assert.equal(params.has("userGuidId"), false);
  assert.equal(params.has("email"), false);
  assert.equal(params.get("page"), "1");

  const rnLearner = { id: 10, guidId: "rn-guid-10", email: "rn@example.com", pathway: "NCLEX_RN" as const };
  assert.equal(matchRecordOwner({ userId: 10 }, rnLearner), true);
  assert.equal(matchRecordOwner({ userId: 99 }, rnLearner), false);
  assert.equal(matchRecordOwner({ title: "No owner fields" }, rnLearner), null);

  const filtered = filterRecordsByLearnerPathway(
    [
      { id: 1, userId: 10, segment: "NCLEX_RN" },
      { id: 2, userId: 10, segment: "NCLEX_PN" },
      { id: 3, userId: 99, segment: "NCLEX_RN" },
    ],
    "NCLEX_RN",
    rnLearner
  );
  assert.deepEqual(
    filtered.map((r) => r.id),
    [1]
  );
});

test("N411-C: Free Access 10-question allowance, fallback keys, idempotency, and subscribed bypass", () => {
  const storage = createMemoryStorage();
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = { localStorage: storage };

  try {
    assert.equal(normalizeLearnerKey({ guidId: "GUID-1", id: 2, email: "a@b.com" }), "guid-1");
    assert.equal(normalizeLearnerKey({ id: 42, email: "a@b.com" }), "id_42");
    assert.equal(normalizeLearnerKey({ email: "Learner@Example.com" }), "email_learner@example.com");
    assert.equal(normalizeLearnerKey(null), "guest");

    const learnerKey = normalizeLearnerKey({ guidId: "qa-free-1" });
    const rnKey = getFreeAccessStorageKey("NCLEX_RN", learnerKey);
    const pnKey = getFreeAccessStorageKey("NCLEX_PN", learnerKey);
    assert.notEqual(rnKey, pnKey);

    for (let i = 1; i <= 10; i++) {
      recordFreeAccessQuestionAttempt("NCLEX_RN", learnerKey, `exam-1:q-${i}`);
    }
    // Duplicate attempt on already-saved question must remain idempotent
    const afterDup = recordFreeAccessQuestionAttempt("NCLEX_RN", learnerKey, "exam-1:q-1");
    assert.equal(afterDup.used, FREE_ACCESS_QUESTION_LIMIT);
    assert.equal(afterDup.remaining, 0);
    assert.equal(afterDup.exhausted, true);

    // PN allowance remains untouched by RN attempts
    const pnState = readClientFreeAllowance("NCLEX_PN", learnerKey);
    assert.equal(pnState.used, 0);
    assert.equal(pnState.remaining, FREE_ACCESS_QUESTION_LIMIT);

    // Subscribed learners bypass the 10-question cap cleanly
    const pool = Array.from({ length: 30 }, (_, idx) => ({ id: idx + 1 }));
    assert.equal(capFreeAccessQuestions(pool, true, false).length, 30);
    const subscribedEval = evaluateFreeAccessExamState({
      isPublicAccess: false,
      hasFullAccess: true,
      rawQuestionCount: 30,
      restrictedQuestionCount: 30,
    });
    assert.equal(subscribedEval.status, "full_access");
    assert.equal(subscribedEval.isFreeAccessMode, false);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test("N411-D: Exam integrity stripping, forged upsert rejection, and all 16 RN/PN exam layouts", () => {
  const rawSession = {
    exam: {
      guidId: "exam-rn-1",
      selectedMode: "Exam",
      totalScore: 95,
    },
    sections: [
      {
        questions: [
          {
            id: 101,
            stem: "Client safety priority question",
            correctOptionIds: [2],
            rationale: "Secret rationale",
            options: [
              { id: 1, text: "Option A", isCorrect: false, explanation: "No" },
              { id: 2, text: "Option B", isCorrect: true, explanation: "Yes" },
            ],
          },
        ],
      },
    ],
  };

  // Even if client passes mode=tutor, requireServerTutorClaim=true prevents premature answer disclosure
  const stripped = stripAnswerKeysFromExamSession(rawSession, {
    mode: "tutor",
    requireServerTutorClaim: true,
  }) as {
    exam: Record<string, unknown>;
    sections: Array<{ questions: Array<Record<string, unknown> & { options: Array<Record<string, unknown>> }> }>;
  };

  assert.equal("totalScore" in stripped.exam, false);
  const q = stripped.sections[0].questions[0];
  assert.equal("correctOptionIds" in q, false);
  assert.equal("rationale" in q, false);
  assert.equal("isCorrect" in q.options[1], false);
  assert.equal("explanation" in q.options[1], false);

  const forgedUpsert = validateUpsertPayloadIntegrity(
    {
      actionGroup: "ExamAnswers",
      submissionType: "ActionSingleChoice",
      examId: 1,
      questionId: 101,
      answer: 2,
      isCorrect: true,
      score: 100,
    },
    "ExamAnswers"
  );
  assert.equal(forgedUpsert.valid, false);

  const layouts = ["atlas", "cascade", "classic", "generic", "glacial", "orbit", "pulse", "zen"];
  for (const slug of ["nclex-rn", "nclex-pn"] as const) {
    for (const layout of layouts) {
      const pageSrc = readSource(`src/app/web/(livexams)/${slug}/vista/exam/(layout)/${layout}/page.tsx`);
      const footerSrc = readSource(
        `src/app/web/(livexams)/${slug}/vista/exam/(layout)/${layout}/partials/StickyFooter.tsx`
      );
      assert.ok(pageSrc.includes("usePathwayFreeAccessExam"), `${slug}/${layout} must wire usePathwayFreeAccessExam`);
      assert.ok(pageSrc.includes("useLiveStrataExamContext"), `${slug}/${layout} must wire useLiveStrataExamContext`);
      assert.ok(pageSrc.includes("useLiveExamActionContext"), `${slug}/${layout} must wire useLiveExamActionContext`);
      assert.ok(
        pageSrc.includes(`/dashboards/${slug}/vista/assessment/exams/results/distinct`),
        `${slug}/${layout} page.tsx must route to /dashboards/${slug}/vista/assessment/exams/results/distinct`
      );
      assert.ok(
        footerSrc.includes(`const VISTA_STRATA_PANEL = "${slug}"`),
        `${slug}/${layout} StickyFooter.tsx must set VISTA_STRATA_PANEL = "${slug}"`
      );
      assert.ok(
        footerSrc.includes("const BASE_TOGGLE_ROUTE = `/dashboards/${VISTA_STRATA_PANEL}/vista/${VISTA_STRATA}`"),
        `${slug}/${layout} StickyFooter.tsx must build BASE_TOGGLE_ROUTE from VISTA_STRATA_PANEL`
      );
    }
  }
});

test("N411-E: Backend transport retries idempotent GET once and never retries non-idempotent POST", async () => {
  const originalFetch = globalThis.fetch;
  let getCalls = 0;
  let postCalls = 0;

  try {
    globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      const method = (init?.method ?? "GET").toUpperCase();
      if (method === "GET") {
        getCalls += 1;
        if (getCalls === 1) throw new Error("ECONNRESET");
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }
      postCalls += 1;
      throw new Error("ETIMEDOUT");
    }) as typeof fetch;

    const getRes = await fetchWithBackendRetry("https://explicitbackend.com/api/test", { method: "GET" }, { retryDelayMs: 1 });
    assert.equal(getRes.status, 200);
    assert.equal(getCalls, 2);

    await assert.rejects(
      () => fetchWithBackendRetry("https://explicitbackend.com/api/test", { method: "POST" }, { retryDelayMs: 1 }),
      BackendTransportUnavailableError
    );
    assert.equal(postCalls, 1);
    assert.equal(isRedirectResponse({ status: 302, type: "default" }), true);
    assert.equal(isRedirectResponse({ status: 200, type: "default" }), false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("N411-F: PrepFord AI enforces active exam integrity lock and Message Support stays separate", () => {
  const activeExamCtx = buildGroundedLearningContext("NCLEX_RN", {
    route: "/nclex-rn/vista/exam/generic",
    pageType: "assessment",
    assessment: {
      mode: "standalone",
      deliveryMode: "assessment",
      submitted: false,
      questionStem: "Which intervention comes first?",
      rationale: "Should not be disclosed in active exam mode",
    },
  });
  assert.equal(activeExamCtx.assessmentIntegrityRestricted, true);
  assert.equal(activeExamCtx.sanitizedPageContext?.assessment?.rationale, undefined);
  assert.ok(activeExamCtx.summaryText.includes("ASSESSMENT INTEGRITY LOCK"));

  const supportRouteSrc = readSource("src/app/api/auth/support/message/route.ts");
  assert.ok(supportRouteSrc.includes("verifyLearnerSession"));
  assert.ok(supportRouteSrc.includes("Method Not Allowed"));
  assert.ok(supportRouteSrc.includes('method === "GET"'));
});
