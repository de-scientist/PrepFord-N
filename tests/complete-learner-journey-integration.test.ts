import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

import { GET as getSession } from "../src/app/api/auth/session/route";
import { POST as postPasswordRecovery } from "../src/app/api/auth/recovery/password/route";
import { POST as postSocialRecovery } from "../src/app/api/auth/recovery/social/route";
import { GET as getDocument } from "../src/app/api/nexus/strata/content/document/route";
import { GET as getCognition } from "../src/app/api/nexus/strata/content/cognition/route";
import { POST as postExam } from "../src/app/api/nexus/strata/assessment/exam/route";
import {
  GET as getSupportMessage,
  POST as postSupportMessage,
  DELETE as deleteSupportMessage,
} from "../src/app/api/auth/support/message/route";
import { GET as getCommunity } from "../src/app/api/community/route";

function mockJsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

test("LJ-01: /api/auth/session calls /api/castoline/system/user/list/current and normalizes .NET data envelope", async () => {
  const originalFetch = globalThis.fetch;
  let calledUrl = "";
  globalThis.fetch = (async (url: string | URL | Request) => {
    calledUrl = String(url);
    return mockJsonResponse({
      success: true,
      data: { id: 42, email: "rn@prepford.org", pathway: "NCLEX_RN" },
    });
  }) as typeof fetch;

  try {
    const req = new NextRequest("http://localhost:3000/api/auth/session", {
      headers: { "x-casto-line": "tok-1", "x-casto-badge": "badge-1" },
    });
    const res = await getSession(req);
    const json = (await res.json()) as Record<string, unknown>;
    assert.equal(res.status, 200);
    assert.ok(calledUrl.endsWith("/api/castoline/system/user/list/current"));
    assert.ok(!calledUrl.includes("/api/castoline/auth/system/user"));
    assert.equal(json.logged_in, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("LJ-02: Password and social recovery map steps to CastoLineSystemUserHeed support endpoints", async () => {
  const originalFetch = globalThis.fetch;
  const calls: Array<{ url: string; method: string }> = [];
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), method: init?.method || "GET" });
    return mockJsonResponse({ success: true });
  }) as typeof fetch;

  try {
    await postPasswordRecovery(
      new NextRequest("http://localhost:3000/api/auth/recovery/password", {
        method: "POST",
        body: JSON.stringify({ step: "request", email: "u@prepford.org", context: "password" }),
      })
    );
    await postPasswordRecovery(
      new NextRequest("http://localhost:3000/api/auth/recovery/password", {
        method: "POST",
        body: JSON.stringify({
          step: "verify",
          email: "u@prepford.org",
          code: "123456",
          context: "password",
        }),
      })
    );
    await postSocialRecovery(
      new NextRequest("http://localhost:3000/api/auth/recovery/social", {
        method: "POST",
        body: JSON.stringify({
          step: "reset",
          email: "u@prepford.org",
          code: "123456",
          context: "social",
          loginMethod: "password",
          password: "Secret123!",
        }),
      })
    );

    assert.equal(calls.length, 3);
    assert.ok(calls[0].url.endsWith("/api/castoline/strata/support/password/store"));
    assert.equal(calls[0].method, "POST");
    assert.ok(calls[1].url.endsWith("/api/castoline/strata/support/password/update"));
    assert.equal(calls[1].method, "PUT");
    assert.ok(calls[2].url.endsWith("/api/castoline/strata/support/social/delete"));
    assert.equal(calls[2].method, "DELETE");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("LJ-03: Content BFF routes forward to /api/castoline/nexus/contents/*", async () => {
  const originalFetch = globalThis.fetch;
  const urls: string[] = [];
  globalThis.fetch = (async (url: string | URL | Request) => {
    const u = String(url);
    urls.push(u);
    if (u.includes("/api/castoline/system/user/list/current")) {
      return mockJsonResponse({
        success: true,
        data: { id: 7, email: "pn@prepford.org", pathway: "NCLEX_PN" },
      });
    }
    return mockJsonResponse({ success: true, data: { items: [] } });
  }) as typeof fetch;

  try {
    const docRes = await getDocument(
      new NextRequest("http://localhost:3000/api/nexus/strata/content/document?fetchtype=absolute", {
        headers: { "x-casto-line": "tok-pn", "x-casto-badge": "badge-pn" },
      })
    );
    assert.equal(docRes.status, 200);

    const cogRes = await getCognition(
      new NextRequest("http://localhost:3000/api/nexus/strata/content/cognition?fetchtype=absolute")
    );
    assert.equal(cogRes.status, 200);

    const contentCalls = urls.filter((u) => u.includes("/contents/list/absolute"));
    assert.equal(contentCalls.length, 2);
    assert.ok(contentCalls.every((u) => u.includes("/api/castoline/nexus/contents/list/absolute")));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("LJ-04: Exam creation enforces admin auth and forwards to /exams/assessment/store", async () => {
  const originalFetch = globalThis.fetch;
  const urls: string[] = [];
  globalThis.fetch = (async (url: string | URL | Request) => {
    const u = String(url);
    urls.push(u);
    if (u.includes("/api/castoline/system/user/list/current")) {
      return mockJsonResponse({
        success: true,
        data: { id: 1, role: "admin", roles: ["admin"] },
      });
    }
    return mockJsonResponse({ success: true, data: { id: 99 } });
  }) as typeof fetch;

  try {
    const res = await postExam(
      new NextRequest("http://localhost:3000/api/nexus/strata/assessment/exam", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-casto-line": "adm-tok",
          "x-casto-badge": "adm-badge",
        },
        body: JSON.stringify({ title: "NCLEX-RN Predictor" }),
      })
    );
    assert.equal(res.status, 200);
    assert.ok(urls.some((u) => u.endsWith("/api/castoline/strata/assessment/exams/assessment/store")));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("LJ-05: Support message BFF enforces learner session, valid fetchtype, and blocks DELETE", async () => {
  const anonRes = await getSupportMessage(
    new NextRequest("http://localhost:3000/api/auth/support/message?fetchtype=current")
  );
  assert.equal(anonRes.status, 401);

  const badFetchtypeRes = await getSupportMessage(
    new NextRequest("http://localhost:3000/api/auth/support/message?fetchtype=absolute", {
      headers: { "x-casto-line": "t", "x-casto-badge": "b" },
    })
  );
  assert.equal(badFetchtypeRes.status, 400);

  const anonPostRes = await postSupportMessage(
    new NextRequest("http://localhost:3000/api/auth/support/message", {
      method: "POST",
      body: JSON.stringify({ message: "Need help" }),
    })
  );
  assert.equal(anonPostRes.status, 401);

  const delRes = await deleteSupportMessage();
  assert.equal(delRes.status, 405);
});

test("LJ-06: Community BFF discloses CastoLineSystemForum route family as CONTRACT_UNVERIFIED", async () => {
  const res = await getCommunity(
    new NextRequest("http://localhost:3000/api/community?pathway=NCLEX_RN")
  );
  assert.equal(res.status, 200);
  const json = (await res.json()) as Record<string, unknown>;
  assert.equal(json.backendPersistenceSupported, false);
  assert.equal(json.availableForumRoutes, "/api/castoline/users/forum/*");
  assert.equal(json.contractStatus, "CONTRACT_UNVERIFIED");
});
