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

const ROOT = process.cwd();

function readSource(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

function createMemoryStorage() {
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

test("N49-BE-01: /api/auth/logout rejects unauthenticated calls with 401 and never sends empty headers", async () => {
  const { POST } = await import("../src/app/api/auth/logout/route");
  const originalFetch = globalThis.fetch;
  let fetchCalled = false;

  globalThis.fetch = (async () => {
    fetchCalled = true;
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  }) as typeof fetch;

  try {
    const req = new NextRequest("http://localhost:3000/api/auth/logout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ fetchType: "distinct", targetDashboard: "web" }),
    });
    const res = await POST(req);
    assert.equal(res.status, 401);
    assert.equal(fetchCalled, false, "Must not call backend when session headers are absent");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("N49-BE-02: /api/nexus/dominion/subscription/package defaults parentTableName=program and validates invalid values", async () => {
  const originalBase = process.env.SKEW_LINE_DOTNET_BASE_URL;
  process.env.SKEW_LINE_DOTNET_BASE_URL = "https://explicitbackend.com";
  const { GET } = await import("../src/app/api/nexus/dominion/subscription/package/route");
  const originalFetch = globalThis.fetch;
  const calledUrls: string[] = [];

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    calledUrls.push(url);
    if (url.endsWith("/api/castoline/system/user/list/current")) {
      return new Response(
        JSON.stringify({
          id: 42,
          guidId: "user-guid-42",
          email: "learner@prepford.com",
          role: "Learner",
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    }
    return new Response(
      JSON.stringify({ success: true, data: { items: [], skewTotal: 0, skewTotalPages: 1 } }),
      { status: 200, headers: { "content-type": "application/json" } }
    );
  }) as typeof fetch;

  try {
    const validReq = new NextRequest(
      "http://localhost:3000/api/nexus/dominion/subscription/package?fetchtype=discrete&dynamicPage=1&dynamicPerPage=10",
      {
        headers: {
          "x-casto-line": "token-123",
          "x-casto-badge": "badge-123",
        },
      }
    );
    const validRes = await GET(validReq);
    assert.equal(validRes.status, 200);
    const packageUrl = calledUrls.find((u) => u.includes("/subscription/packages/list/discrete"));
    assert.ok(packageUrl, "Should call subscription packages endpoint");
    assert.ok(
      packageUrl!.includes("parentTableName=program"),
      `Expected parentTableName=program default, got: ${packageUrl}`
    );

    const invalidReq = new NextRequest(
      "http://localhost:3000/api/nexus/dominion/subscription/package?fetchtype=discrete&parentTableName=invalid_table",
      {
        headers: {
          "x-casto-line": "token-123",
          "x-casto-badge": "badge-123",
        },
      }
    );
    const invalidRes = await GET(invalidReq);
    assert.equal(invalidRes.status, 400);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalBase === undefined) delete process.env.SKEW_LINE_DOTNET_BASE_URL;
    else process.env.SKEW_LINE_DOTNET_BASE_URL = originalBase;
  }
});

test("N49-BE-03: /api/seek and /api/auth/support/message use fetchWithBackendRetry on GET and return 503 on transport failure", async () => {
  const originalBase = process.env.SKEW_LINE_DOTNET_BASE_URL;
  process.env.SKEW_LINE_DOTNET_BASE_URL = "https://explicitbackend.com";
  const { GET: seekGet } = await import("../src/app/api/seek/route");
  const originalFetch = globalThis.fetch;
  let attempts = 0;

  globalThis.fetch = (async () => {
    attempts += 1;
    throw new Error("connect ETIMEDOUT");
  }) as typeof fetch;

  try {
    const req = new NextRequest("http://localhost:3000/api/seek?fetchtype=history");
    const res = await seekGet(req);
    assert.equal(res.status, 503);
    assert.equal(attempts, 2, "Idempotent GET should retry once on transport error");
  } finally {
    globalThis.fetch = originalFetch;
    if (originalBase === undefined) delete process.env.SKEW_LINE_DOTNET_BASE_URL;
    else process.env.SKEW_LINE_DOTNET_BASE_URL = originalBase;
  }

  for (const relPath of [
    "src/app/api/seek/route.ts",
    "src/app/api/auth/support/message/route.ts",
    "src/app/api/nexus/dominion/subscription/package/route.ts",
    "src/app/api/nexus/strata/assessment/exam/route.ts",
    "src/app/api/nexus/strata/assessment/assessment/route.ts",
    "src/app/api/nexus/strata/assessment/result/route.ts",
    "src/app/api/nexus/strata/learning/program/route.ts",
    "src/app/api/nexus/strata/learning/subject/route.ts",
  ]) {
    const src = readSource(relPath);
    assert.match(src, /fetchWithBackendRetry/, `${relPath} must use fetchWithBackendRetry`);
    assert.match(src, /BackendTransportUnavailableError/, `${relPath} must map transport failure to 503`);
  }
});

test("N49-FREE-01: Free Access scopes by learnerKey & pathway, persists across reloads, deduplicates, and handles corrupted storage", () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  const localStorage = createMemoryStorage();
  (globalThis as { window?: unknown }).window = { localStorage };

  try {
    const rnKey = normalizeLearnerKey({ guidId: "Learner-RN-01" });
    const pnKey = normalizeLearnerKey({ guidId: "Learner-RN-01" });
    const emailKey = normalizeLearnerKey({ email: "Nurse@PrepFord.com" });

    assert.equal(rnKey, "learner-rn-01");
    assert.equal(emailKey, "email_nurse@prepford.com");
    assert.notEqual(
      getFreeAccessStorageKey("NCLEX_RN", rnKey),
      getFreeAccessStorageKey("NCLEX_PN", pnKey)
    );

    // Corrupted localStorage entry fails safely to 0 used / 10 remaining
    localStorage.setItem(getFreeAccessStorageKey("NCLEX_RN", rnKey), "{bad-json");
    const recovered = readClientFreeAllowance("NCLEX_RN", rnKey);
    assert.equal(recovered.used, 0);
    assert.equal(recovered.remaining, FREE_ACCESS_QUESTION_LIMIT);
    assert.equal(recovered.exhausted, false);

    // Record 3 unique attempts + 1 duplicate
    recordFreeAccessQuestionAttempt("NCLEX_RN", rnKey, "exam-1:101");
    recordFreeAccessQuestionAttempt("NCLEX_RN", rnKey, "exam-1:101"); // duplicate
    recordFreeAccessQuestionAttempt("NCLEX_RN", rnKey, "exam-1:102");
    const afterThree = recordFreeAccessQuestionAttempt("NCLEX_RN", rnKey, "exam-2:201");
    assert.equal(afterThree.used, 3);
    assert.equal(afterThree.remaining, 7);
    assert.equal(afterThree.exhausted, false);

    // PN pathway remains untouched
    const pnState = readClientFreeAllowance("NCLEX_PN", pnKey);
    assert.equal(pnState.used, 0);
    assert.equal(pnState.remaining, FREE_ACCESS_QUESTION_LIMIT);

    // Exhaust up to 10
    for (let i = 4; i <= 12; i++) {
      recordFreeAccessQuestionAttempt("NCLEX_RN", rnKey, `exam-2:${200 + i}`);
    }
    const exhausted = readClientFreeAllowance("NCLEX_RN", rnKey);
    assert.equal(exhausted.used, 10);
    assert.equal(exhausted.remaining, 0);
    assert.equal(exhausted.exhausted, true);

    // Subscribed learner bypasses Free Access cap completely
    const allQuestions = Array.from({ length: 25 }, (_, i) => ({ id: i + 1 }));
    const subCapped = capFreeAccessQuestions(
      allQuestions,
      true,
      false,
      reconcileFreeAllowance(null, exhausted),
      0
    );
    assert.equal(subCapped.length, 25);

    const subEval = evaluateFreeAccessExamState({
      isPublicAccess: false,
      hasFullAccess: true,
      rawQuestionCount: 25,
      restrictedQuestionCount: 25,
      backendAllowance: reconcileFreeAllowance(null, exhausted),
    });
    assert.equal(subEval.status, "full_access");
    assert.equal(subEval.canAttemptQuestions, true);

    // Unsubscribed exhausted learner on a new exam is blocked
    const freeEval = evaluateFreeAccessExamState({
      isPublicAccess: false,
      hasFullAccess: false,
      rawQuestionCount: 25,
      restrictedQuestionCount: 0,
      backendAllowance: reconcileFreeAllowance(null, exhausted),
      alreadyAnsweredInExamCount: 0,
    });
    assert.equal(freeEval.status, "free_access_exhausted");
    assert.equal(freeEval.canAttemptQuestions, false);

    // Pathway-specific upgrade routes
    assert.equal(getFreeAccessSubscriptionHref("NCLEX_RN"), "/dashboards/nclex-rn/vista/subscriptions/items");
    assert.equal(getFreeAccessSubscriptionHref("NCLEX_PN"), "/dashboards/nclex-pn/vista/subscriptions/items");
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  }
});

test("N49-SUB-01: useExamAccessGuard skips unauthenticated subscription package fetch and logoutService skips empty-session POST", () => {
  const guardSrc = readSource("src/components/common/dashboards/modals/useExamAccessGuard.tsx");
  assert.match(guardSrc, /enabled:\s*!loading\s*&&\s*Boolean\(user\)/);

  const logoutSrc = readSource("src/lib/services/auth/logoutService.ts");
  assert.match(logoutSrc, /!sessionHeaders\["x-casto-line"\]\s*\|\|\s*!sessionHeaders\["x-casto-badge"\]/);
});
