import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import {
  verifyCatalogueMutationAuthorization,
  PERMITTED_CATALOGUE_ADMIN_ROLES,
} from "../src/lib/auth/catalogueAuthorization";
import {
  normalizeExamItemContract,
  normalizeExamPayload,
} from "../src/lib/utils/exams/examContract";
import {
  ALLOWED_ASSESSMENT_IDS,
  ALLOWED_ASSESSMENT_GUIDS,
  ALLOWED_PARENT_TABLE_NAMES,
  NCLEX_RN_CONFIG,
  NCLEX_PN_CONFIG,
} from "../src/lib/config/nclexProgramIdentity";

const root = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

// Helper to intercept console logs during a function execution
function captureConsoleOutput(fn: () => Promise<void> | void): { logs: string[]; errors: string[] } {
  const logs: string[] = [];
  const errors: string[] = [];

  const originalLog = console.log;
  const originalError = console.error;

  console.log = (...args: unknown[]) => {
    logs.push(args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" "));
  };
  console.error = (...args: unknown[]) => {
    errors.push(args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" "));
  };

  try {
    const res = fn();
    if (res instanceof Promise) {
      throw new Error("captureConsoleOutput used synchronously on Promise");
    }
  } finally {
    console.log = originalLog;
    console.error = originalError;
  }

  return { logs, errors };
}

async function captureConsoleOutputAsync(
  fn: () => Promise<void>
): Promise<{ logs: string[]; errors: string[] }> {
  const logs: string[] = [];
  const errors: string[] = [];

  const originalLog = console.log;
  const originalError = console.error;

  console.log = (...args: unknown[]) => {
    logs.push(args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" "));
  };
  console.error = (...args: unknown[]) => {
    errors.push(args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" "));
  };

  try {
    await fn();
  } finally {
    console.log = originalLog;
    console.error = originalError;
  }

  return { logs, errors };
}

// ─────────────────────────────────────────────────────────────────────────────
// SEC-01: Candidate Credentials Never Exposed in Server Logs
// ─────────────────────────────────────────────────────────────────────────────
test("SEC-01: Login and registration routes never emit credentials, passwords, or PINs to logs", async () => {
  const loginSrc = read("src/app/api/auth/login/route.ts");
  const registerSrc = read("src/app/api/auth/register/route.ts");

  // Source-level checks: ensure raw JSON.stringify(body) is removed
  assert.doesNotMatch(loginSrc, /console\.log\(.*JSON\.stringify\(body\).*\)/);
  assert.doesNotMatch(loginSrc, /console\.log\(.*responseBody.*\)/);
  assert.doesNotMatch(registerSrc, /console\.log\(.*JSON\.stringify\(body\).*\)/);
  assert.doesNotMatch(registerSrc, /console\.log\(.*responseBody.*\)/);

  // Runtime verification: Mock global fetch for login and execute POST
  const secretPassword = "SuperSecretCandidatePassword!@#123";
  const secretPin = "9876";

  const { POST: loginPost } = await import("../src/app/api/auth/login/route");

  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          success: true,
          user: { castoBadge: "badge-xyz", castoLine: "session-secret-token" },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );

    const loginReq = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "candidate@example.com",
        password: secretPassword,
        loginMethod: "password",
        LoginProvider: "email",
      }),
    });

    const { logs, errors } = await captureConsoleOutputAsync(async () => {
      await loginPost(loginReq);
    });

    const combinedOutput = [...logs, ...errors].join("\n");
    assert.ok(
      !combinedOutput.includes(secretPassword),
      "Secret password must NEVER appear in console logs or errors"
    );
    assert.ok(
      !combinedOutput.includes("session-secret-token"),
      "Response session tokens must NEVER appear in console logs"
    );

    // Verify registration route runtime logging
    const { POST: registerPost } = await import("../src/app/api/auth/register/route");

    const registerReq = new NextRequest("http://localhost:3000/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "testcandidate",
        email: "candidate2@example.com",
        phone: "+1234567890",
        password: secretPassword,
        passwordConfirmation: secretPassword,
        pin: secretPin,
        pinConfirmation: secretPin,
        loginMethod: "both",
        agree: true,
        challenge: "test-challenge",
      }),
    });

    const regOutput = await captureConsoleOutputAsync(async () => {
      await registerPost(registerReq);
    });

    const regCombined = [...regOutput.logs, ...regOutput.errors].join("\n");
    assert.ok(!regCombined.includes(secretPassword), "Password must not appear in registration logs");
    assert.ok(!regCombined.includes(secretPin), "PIN must not appear in registration logs");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// SEC-02: Active Session Tokens Never Exposed in Server Logs
// ─────────────────────────────────────────────────────────────────────────────
test("SEC-02: Session route sanitizes diagnostics and never logs active session tokens", async () => {
  const sessionSrc = read("src/app/api/auth/session/route.ts");

  // Must not log { castoLine, castoBadge } objects with plain token values
  assert.doesNotMatch(sessionSrc, /console\.log\([^)]*\{\s*castoLine,\s*castoBadge\s*\}\)/);

  const secretSessionToken = "x-token-999888-active-candidate-session";
  const secretBadge = "x-badge-777666";

  const { GET: sessionGet } = await import("../src/app/api/auth/session/route");

  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ logged_in: true, id: 123 }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });

    const req = new Request("http://localhost:3000/api/auth/session", {
      headers: {
        "x-casto-line": secretSessionToken,
        "x-casto-badge": secretBadge,
      },
    });

    const { logs, errors } = await captureConsoleOutputAsync(async () => {
      await sessionGet(req);
    });

    const combinedOutput = [...logs, ...errors].join("\n");
    assert.ok(
      !combinedOutput.includes(secretSessionToken),
      "Active session token x-casto-line must NEVER appear in server logs"
    );
    assert.ok(
      !combinedOutput.includes(secretBadge),
      "Session badge x-casto-badge must NEVER appear in server logs"
    );
    assert.ok(
      combinedOutput.includes('"hasCastoLine":true') || combinedOutput.includes("hasCastoLine: true"),
      "Safe boolean presence diagnostic is retained"
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// SEC-03: Catalogue BFF Mutation Route Authorization
// ─────────────────────────────────────────────────────────────────────────────
test("SEC-03: Catalogue mutation routes enforce authentication, role check, payload validation, and fail-closed", async () => {
  const originalFetch = globalThis.fetch;

  try {
    // 1. Unauthenticated mutation attempt (no session headers) -> 401
    const unauthReq = new NextRequest("http://localhost:3000/api/nexus/strata/learning/program", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Malicious Programme" }),
    });

    let backendCalled = false;
    globalThis.fetch = async () => {
      backendCalled = true;
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    };

    const unauthRes = await verifyCatalogueMutationAuthorization(unauthReq, "POST", { name: "Malicious" });
    assert.equal(unauthRes.authorized, false);
    assert.equal(unauthRes.response?.status, 401);
    assert.equal(backendCalled, false, "Backend proxy must NEVER be called for unauthenticated mutation");

    // 2. Empty or missing mutation payload -> 400 Bad Request
    const emptyPayloadReq = new NextRequest("http://localhost:3000/api/nexus/strata/learning/program", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-casto-line": "some-token",
        "x-casto-badge": "some-badge",
      },
      body: JSON.stringify({}),
    });

    const emptyRes = await verifyCatalogueMutationAuthorization(emptyPayloadReq, "POST", {});
    assert.equal(emptyRes.authorized, false);
    assert.equal(emptyRes.response?.status, 400);

    // 3. Authenticated non-admin learner -> 403 Forbidden
    globalThis.fetch = async (url) => {
      if (String(url).includes("/api/castoline/system/user/list/current")) {
        return new Response(
          JSON.stringify({
            id: 42,
            username: "learner1",
            role: "learner",
            roles: [{ name: "learner" }],
            userType: "user",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      backendCalled = true;
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    };

    const learnerReq = new NextRequest("http://localhost:3000/api/nexus/strata/learning/program", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-casto-line": "learner-token",
        "x-casto-badge": "learner-badge",
      },
      body: JSON.stringify({ name: "Attempted Programme Creation" }),
    });

    backendCalled = false;
    const learnerRes = await verifyCatalogueMutationAuthorization(learnerReq, "POST", { name: "Attempted" });
    assert.equal(learnerRes.authorized, false);
    assert.equal(learnerRes.response?.status, 403);
    assert.equal(backendCalled, false, "Backend mutation proxy must NEVER be called for non-admin learner");

    // 4. Authorized administrator -> authorized: true
    globalThis.fetch = async (url) => {
      if (String(url).includes("/api/castoline/system/user/list/current")) {
        return new Response(
          JSON.stringify({
            id: 1,
            username: "admin_user",
            roles: [{ name: "admin" }],
            userType: "admin",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    };

    const adminReq = new NextRequest("http://localhost:3000/api/nexus/strata/learning/program", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-casto-line": "admin-token",
        "x-casto-badge": "admin-badge",
      },
      body: JSON.stringify({ name: "Valid Update" }),
    });

    const adminRes = await verifyCatalogueMutationAuthorization(adminReq, "POST", { name: "Valid Update" });
    assert.equal(adminRes.authorized, true);

    // 5. Fail closed if backend verification service returns error (500)
    globalThis.fetch = async () =>
      new Response("Internal Server Error", { status: 500 });

    const failClosedRes = await verifyCatalogueMutationAuthorization(adminReq, "POST", { name: "Valid Update" });
    assert.equal(failClosedRes.authorized, false);
    assert.equal(failClosedRes.response?.status, 403, "Fails closed with 403 on backend error");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DEF-01: Subscription Item parentTableName Default & Validation
// ─────────────────────────────────────────────────────────────────────────────
test("DEF-01: Subscription items BFF route defaults parentTableName to 'program' and validates values", async () => {
  assert.ok(ALLOWED_PARENT_TABLE_NAMES.has("program"));

  const { GET: subItemGet } = await import("../src/app/api/nexus/dominion/subscription/item/route");

  const originalFetch = globalThis.fetch;
  try {
    let forwardedUrl = "";

    globalThis.fetch = async (url) => {
      forwardedUrl = String(url);
      return new Response(
        JSON.stringify({
          data: {
            items: [
              { name: "NCLEX RN STANDARD", amount: 79 },
              { name: "NCLEX RN PREMIUM", amount: 159 },
              { name: "NCLEX RN DELUXE", amount: 239 },
            ],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    };

    // 1. Omitted parentTableName -> safely defaulted to "program"
    const reqWithoutParentTable = new NextRequest(
      "http://localhost:3000/api/nexus/dominion/subscription/item?fetchtype=distinct&parentName=NCLEX_RN"
    );

    const res1 = await subItemGet(reqWithoutParentTable);
    assert.equal(res1.status, 200);
    assert.ok(
      forwardedUrl.includes("parentTableName=program"),
      "BFF must forward parentTableName=program when omitted by caller"
    );
    assert.ok(forwardedUrl.includes("parentName=NCLEX_RN"));

    // 2. Explicit valid parentTableName="program" -> preserved
    const reqWithValidParentTable = new NextRequest(
      "http://localhost:3000/api/nexus/dominion/subscription/item?fetchtype=distinct&parentName=NCLEX_PN&parentTableName=program"
    );

    const res2 = await subItemGet(reqWithValidParentTable);
    assert.equal(res2.status, 200);
    assert.ok(forwardedUrl.includes("parentTableName=program"));
    assert.ok(forwardedUrl.includes("parentName=NCLEX_PN"));

    // 3. Invalid parentTableName -> rejected with HTTP 400
    const reqWithInvalidParentTable = new NextRequest(
      "http://localhost:3000/api/nexus/dominion/subscription/item?fetchtype=distinct&parentName=NCLEX_RN&parentTableName=invalid_table_xyz"
    );

    const res3 = await subItemGet(reqWithInvalidParentTable);
    assert.equal(res3.status, 400);
    const body3 = await res3.json();
    assert.ok(body3.error.includes("Invalid parentTableName parameter"));

    // 4. Non-NCLEX parentName -> rejected with HTTP 400
    const reqNonNclex = new NextRequest(
      "http://localhost:3000/api/nexus/dominion/subscription/item?fetchtype=distinct&parentName=HESI_A2"
    );

    const res4 = await subItemGet(reqNonNclex);
    assert.equal(res4.status, 400);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DEF-02: Auth Session Route 302 Redirect & Safe Response Handling
// ─────────────────────────────────────────────────────────────────────────────
test("DEF-02: Session BFF route handles 302 redirects, HTML, empty bodies, and genuine backend failures", async () => {
  const { GET: sessionGet } = await import("../src/app/api/auth/session/route");

  const originalFetch = globalThis.fetch;
  try {
    // 1. Unauthenticated 302 Found redirect (restoration redirect) -> clean logged_in: false (status 200)
    globalThis.fetch = async () =>
      new Response("", {
        status: 302,
        headers: { Location: "/web/restoration/lost?path=%2Fapi%2Fcastoline%2Fauth%2Fsystem%2Fuser" },
      });

    const unauthReq = new NextRequest("http://localhost:3000/api/auth/session");
    const res1 = await sessionGet(unauthReq);
    assert.equal(res1.status, 200);
    const body1 = await res1.json();
    assert.equal(body1.logged_in, false);

    // 2. HTML response body (e.g. from followed proxy redirect) -> does NOT throw SyntaxError
    globalThis.fetch = async () =>
      new Response("<!DOCTYPE html><html><body><h1>Session Restoration</h1></body></html>", {
        status: 200,
        headers: { "Content-Type": "text/html" },
      });

    const res2 = await sessionGet(unauthReq);
    assert.equal(res2.status, 200);
    const body2 = await res2.json();
    assert.equal(body2.logged_in, false);

    // 3. Empty response body -> clean logged_in: false
    globalThis.fetch = async () =>
      new Response("", {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });

    const res3 = await sessionGet(unauthReq);
    assert.equal(res3.status, 200);
    const body3 = await res3.json();
    assert.equal(body3.logged_in, false);

    // 4. Valid JSON authenticated session response
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ logged_in: true, id: 999, email: "rn@prepford.com" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });

    const res4 = await sessionGet(unauthReq);
    assert.equal(res4.status, 200);
    const body4 = await res4.json();
    assert.equal(body4.logged_in, true);
    assert.equal(body4.id, 999);

    // 5. Expired / Invalid session (401 Unauthorized) -> logged_in: false
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ error: "Access Denied" }), { status: 401 });

    const res5 = await sessionGet(unauthReq);
    assert.equal(res5.status, 200);
    const body5 = await res5.json();
    assert.equal(body5.logged_in, false);

    // 6. Genuine upstream backend failure (500 Internal Server Error) -> preserves 500 status
    globalThis.fetch = async () =>
      new Response("Fatal database crash", { status: 500 });

    const res6 = await sessionGet(unauthReq);
    assert.equal(res6.status, 500, "Genuine 5xx backend failure must NOT be disguised as 200 unauthenticated");
    const body6 = await res6.json();
    assert.equal(body6.error, "Backend service error");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DEF-03: Assessment BFF Route NCLEX Allowlist Scope Filtering
// ─────────────────────────────────────────────────────────────────────────────
test("DEF-03: Assessment BFF route strictly filters non-NCLEX records on absolute and distinct fetch", async () => {
  const { GET: assessmentGet } = await import("../src/app/api/nexus/strata/assessment/assessment/route");

  const originalFetch = globalThis.fetch;
  try {
    // Mock backend returning both NCLEX and non-NCLEX assessment groups
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          data: {
            items: [
              { id: 7, guidId: "1068be22-8f41-444e-b794-d504752a1018", name: "NCLEX RN GROUP" },
              { id: 6, guidId: "c517e71d-f2d6-43ad-b495-9449aa2ed163", name: "NCLEX PN GROUP" },
              { id: 5, guidId: "99999999-0000-0000-0000-000000000005", name: "HESI A2 GROUP" },
              { id: 3, guidId: "88888888-0000-0000-0000-000000000003", name: "ATI TEAS GROUP" },
            ],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );

    // 1. Absolute fetch: non-NCLEX items must be evicted
    const absReq = new NextRequest("http://localhost:3000/api/nexus/strata/assessment/assessment?fetchtype=absolute");
    const absRes = await assessmentGet(absReq);
    assert.equal(absRes.status, 200);
    const absBody = await absRes.json();

    const returnedItems = absBody.data.items;
    assert.equal(returnedItems.length, 2, "Only NCLEX-RN and NCLEX-PN assessment items should be returned");
    assert.ok(returnedItems.some((i: { id: number }) => i.id === NCLEX_RN_CONFIG.assessmentId));
    assert.ok(returnedItems.some((i: { id: number }) => i.id === NCLEX_PN_CONFIG.assessmentId));
    assert.ok(!returnedItems.some((i: { id: number }) => i.id === 5), "HESI A2 must be excluded");
    assert.ok(!returnedItems.some((i: { id: number }) => i.id === 3), "ATI TEAS must be excluded");

    // 2. Distinct fetch with invalid identifier -> rejected with 400
    const invalidDistinctReq = new NextRequest(
      "http://localhost:3000/api/nexus/strata/assessment/assessment?fetchtype=distinct&identifier=hesi-a2"
    );
    const invalidRes = await assessmentGet(invalidDistinctReq);
    assert.equal(invalidRes.status, 400);

    // 3. Distinct fetch with valid NCLEX-RN identifier -> returns filtered items
    const validDistinctReq = new NextRequest(
      "http://localhost:3000/api/nexus/strata/assessment/assessment?fetchtype=distinct&identifier=NCLEX_RN"
    );
    const validRes = await assessmentGet(validDistinctReq);
    assert.equal(validRes.status, 200);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DEF-04: Exam Schema Title vs Name Normalization & Parity
// ─────────────────────────────────────────────────────────────────────────────
test("DEF-04: Exam schema normalization handles title/name mismatches and preserves backward compatibility", () => {
  // 1. Backend response containing only title -> name is populated
  const backendOnlyTitle = normalizeExamItemContract({
    id: 602,
    guidId: "exam-guid-1",
    title: "Visual and Auditory",
  });
  assert.equal(backendOnlyTitle.title, "Visual and Auditory");
  assert.equal(backendOnlyTitle.name, "Visual and Auditory", "name must be populated from title");

  // 2. Legacy response containing only name -> title is populated
  const legacyOnlyName = normalizeExamItemContract({
    id: 603,
    guidId: "exam-guid-2",
    name: "Urinary and Renal",
  });
  assert.equal(legacyOnlyName.name, "Urinary and Renal");
  assert.equal(legacyOnlyName.title, "Urinary and Renal", "title must be populated from name");

  // 3. Response containing both distinct values -> both preserved
  const bothPresent = normalizeExamItemContract({
    id: 604,
    guidId: "exam-guid-3",
    title: "Respiratory Care Exam",
    name: "Respiratory Practice",
  });
  assert.equal(bothPresent.title, "Respiratory Care Exam");
  assert.equal(bothPresent.name, "Respiratory Practice");

  // 4. Missing or empty title does not overwrite meaningful existing name
  const emptyTitle = normalizeExamItemContract({
    id: 605,
    guidId: "exam-guid-4",
    title: "",
    name: "Meaningful Exam Name",
  });
  assert.equal(emptyTitle.name, "Meaningful Exam Name");
  assert.equal(emptyTitle.title, "Meaningful Exam Name");

  // 5. Payload array normalization (e.g. distinct exam catalogue list)
  const cataloguePayload = normalizeExamPayload({
    items: [
      { id: 1, title: "RN Exam 1" },
      { id: 2, name: "RN Exam 2" },
      { id: 3, title: "PN Exam 1", name: "PN Custom Exam 1" },
    ],
  });

  assert.equal(cataloguePayload.items[0].name, "RN Exam 1");
  assert.equal(cataloguePayload.items[1].title, "RN Exam 2");
  assert.equal(cataloguePayload.items[2].title, "PN Exam 1");
  assert.equal(cataloguePayload.items[2].name, "PN Custom Exam 1");
});
