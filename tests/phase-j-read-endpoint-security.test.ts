import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

import {
  GET as subscriptionPackageGET,
  POST as subscriptionPackagePOST,
} from "../src/app/api/nexus/dominion/subscription/package/route";
import {
  GET as subscriptionItemGET,
  POST as subscriptionItemPOST,
} from "../src/app/api/nexus/dominion/subscription/item/route";
import {
  GET as assessmentResultGET,
} from "../src/app/api/nexus/strata/assessment/result/route";
import {
  GET as assessmentExamGET,
} from "../src/app/api/nexus/strata/assessment/exam/route";
import {
  GET as systemUserGET,
} from "../src/app/api/users/user/route";
import {
  validateBackendBaseUrl,
  getBackendTransportStatus,
} from "../src/lib/config/backendTransport";
import {
  NCLEX_RN_CONFIG,
  NCLEX_PN_CONFIG,
} from "../src/lib/config/nclexProgramIdentity";

function withMockFetch<T>(
  mockFn: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
  fn: () => Promise<T>
): Promise<T> {
  const originalFetch = global.fetch;
  global.fetch = mockFn as typeof global.fetch;
  return fn().finally(() => {
    global.fetch = originalFetch;
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. PROTECTED SUBSCRIPTION PACKAGES (subscription/package/route.ts)
// ─────────────────────────────────────────────────────────────────────────────

test("Phase J (PKG-01): Subscription packages GET rejects anonymous and invalid sessions without reaching backend", async () => {
  let backendPackageCalled = false;

  await withMockFetch(
    async (url) => {
      const urlStr = String(url);
      if (urlStr.includes("/subscription/packages/")) {
        backendPackageCalled = true;
      }
      if (urlStr.includes("/api/castoline/system/user/list/current")) {
        return new Response(null, {
          status: 302,
          headers: { Location: "/web/restoration/lost" },
        });
      }
      return new Response(JSON.stringify({ success: true, data: { items: [] } }), {
        status: 200,
      });
    },
    async () => {
      // Anonymous request
      const anonRes = await subscriptionPackageGET(
        new NextRequest(
          "http://localhost/api/nexus/dominion/subscription/package?fetchtype=absolute"
        )
      );
      assert.equal(anonRes.status, 401);
      assert.equal(backendPackageCalled, false);

      // Invalid / expired session (backend returns 302 restoration redirect)
      const invalidRes = await subscriptionPackageGET(
        new NextRequest(
          "http://localhost/api/nexus/dominion/subscription/package?fetchtype=discrete",
          {
            headers: {
              "x-casto-line": "expired-line",
              "x-casto-badge": "expired-badge",
            },
          }
        )
      );
      assert.equal(invalidRes.status, 401);
      assert.equal(backendPackageCalled, false);
    }
  );
});

test("Phase J (PKG-02): Subscription packages GET enforces learner ownership, prunes systemUsers, and strips identity override params", async () => {
  let forwardedUrl = "";

  await withMockFetch(
    async (url, init) => {
      const urlStr = String(url);
      if (urlStr.includes("/api/castoline/system/user/list/current")) {
        return new Response(
          JSON.stringify({
            id: 101,
            guidId: "learner-a-guid",
            email: "learner.a@prepford.test",
            role: "learner",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }

      forwardedUrl = urlStr;
      assert.equal(init?.redirect, "manual");

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            skewTotal: 3,
            items: [
              {
                id: 1,
                name: "NCLEX RN PREMIUM",
                terminalClusterTableName: "strata_programs",
                terminalClusterGuidId: NCLEX_RN_CONFIG.guidId,
                userSubscriptions: [{ subscriptionStatus: "Active" }],
                systemUsers: [
                  {
                    id: 101,
                    guidId: "learner-a-guid",
                    email: "learner.a@prepford.test",
                    phoneNumber: "+15550000101",
                  },
                  {
                    id: 202,
                    guidId: "learner-b-guid",
                    email: "learner.b@prepford.test",
                    phoneNumber: "+15550000202",
                  },
                ],
              },
              {
                id: 2,
                name: "NCLEX RN DELUXE",
                terminalClusterTableName: "strata_programs",
                terminalClusterGuidId: NCLEX_RN_CONFIG.guidId,
                userSubscriptions: [{ subscriptionStatus: "Active" }],
                systemUsers: [
                  {
                    id: 202,
                    guidId: "learner-b-guid",
                    email: "learner.b@prepford.test",
                    phoneNumber: "+15550000202",
                  },
                ],
              },
              {
                // Unowned record on absolute fetch must fail closed
                id: 3,
                name: "UNOWNED RECORD",
                userSubscriptions: [{ subscriptionStatus: "Active" }],
                systemUsers: [],
              },
            ],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    },
    async () => {
      const res = await subscriptionPackageGET(
        new NextRequest(
          "http://localhost/api/nexus/dominion/subscription/package?fetchtype=absolute&userId=202&email=learner.b@prepford.test",
          {
            headers: {
              "x-casto-line": "valid-line-a",
              "x-casto-badge": "valid-badge-a",
            },
          }
        )
      );

      assert.equal(res.status, 200);
      assert.ok(!forwardedUrl.includes("userId=202"), "Must strip client userId override");
      assert.ok(!forwardedUrl.includes("learner.b"), "Must strip client email override");

      const body = (await res.json()) as {
        data: {
          skewTotal: number;
          items: Array<{ id: number; systemUsers: Array<{ id: number; email: string }> }>;
        };
      };

      assert.equal(body.data.items.length, 1);
      assert.equal(body.data.skewTotal, 1);
      assert.equal(body.data.items[0].id, 1);
      assert.equal(body.data.items[0].systemUsers.length, 1);
      assert.equal(body.data.items[0].systemUsers[0].id, 101);
    }
  );
});

test("Phase J (PKG-03): Subscription packages POST requires verified learner session and preserves valid checkout", async () => {
  const anonPost = await subscriptionPackagePOST(
    new NextRequest("http://localhost/api/nexus/dominion/subscription/package", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId: 1 }),
    })
  );
  assert.equal(anonPost.status, 401);

  await withMockFetch(
    async (url) => {
      const urlStr = String(url);
      if (urlStr.includes("/api/castoline/system/user/list/current")) {
        return new Response(
          JSON.stringify({ id: 101, email: "learner.a@prepford.test", role: "learner" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({ success: true, data: { checkoutUrl: "https://pay.example/session" } }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    },
    async () => {
      const validPost = await subscriptionPackagePOST(
        new NextRequest("http://localhost/api/nexus/dominion/subscription/package", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-casto-line": "valid-line-a",
            "x-casto-badge": "valid-badge-a",
          },
          body: JSON.stringify({ itemId: 1 }),
        })
      );
      assert.equal(validPost.status, 200);
    }
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. PUBLIC SUBSCRIPTION ITEMS CATALOGUE (subscription/item/route.ts)
// ─────────────────────────────────────────────────────────────────────────────

test("Phase J (ITEM-01): Public subscription item catalogue remains anonymously accessible and excludes non-NCLEX / privileged mutations", async () => {
  await withMockFetch(
    async () =>
      new Response(
        JSON.stringify({
          success: true,
          data: {
            items: [
              { id: 1, name: "NCLEX RN STANDARD", amount: 49, currency: "USD" },
              { id: 2, name: "HESI A2 PREMIUM", amount: 59, currency: "USD" },
            ],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      ),
    async () => {
      const anonRes = await subscriptionItemGET(
        new NextRequest(
          "http://localhost/api/nexus/dominion/subscription/item?fetchtype=distinct&parentTableName=program&parentName=NCLEX_RN"
        )
      );
      assert.equal(anonRes.status, 200);
      const body = (await anonRes.json()) as {
        data: { items: Array<{ name: string }> };
      };
      assert.equal(body.data.items.length, 1);
      assert.equal(body.data.items[0].name, "NCLEX RN STANDARD");
    }
  );

  // Privileged mutation remains blocked anonymously
  const anonPost = await subscriptionItemPOST(
    new NextRequest("http://localhost/api/nexus/dominion/subscription/item", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Injected Plan" }),
    })
  );
  assert.equal(anonPost.status, 401);
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. ASSESSMENT RESULTS (assessment/result/route.ts)
// ─────────────────────────────────────────────────────────────────────────────

test("Phase J (RES-01): Assessment results GET filters fetchtype=absolute users[] groups, enforces RN/PN isolation, and strips client identity params", async () => {
  let forwardedUrl = "";

  await withMockFetch(
    async (url, init) => {
      const urlStr = String(url);
      if (urlStr.includes("/api/castoline/system/user/list/current")) {
        return new Response(
          JSON.stringify({
            id: 42,
            guidId: "rn-learner-42-guid",
            email: "rn42@prepford.test",
            role: "learner",
            pathway: "NCLEX_RN",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }

      forwardedUrl = urlStr;
      assert.equal(init?.redirect, "manual");

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            totalUsers: 2,
            users: [
              {
                userId: 42,
                userGuidId: "rn-learner-42-guid",
                userName: "rn_learner_42",
                email: "rn42@prepford.test",
                results: [
                  {
                    id: 1,
                    userId: 42,
                    segment: "NCLEX_RN",
                    programGuidId: NCLEX_RN_CONFIG.guidId,
                    percentageScore: 84,
                  },
                  {
                    id: 2,
                    userId: 42,
                    segment: "NCLEX_PN",
                    programGuidId: NCLEX_PN_CONFIG.guidId,
                    percentageScore: 76,
                  },
                ],
              },
              {
                userId: 99,
                userGuidId: "learner-99-guid",
                userName: "other_learner_99",
                email: "other99@prepford.test",
                results: [
                  {
                    id: 3,
                    userId: 99,
                    segment: "NCLEX_RN",
                    programGuidId: NCLEX_RN_CONFIG.guidId,
                    percentageScore: 93,
                  },
                ],
              },
            ],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    },
    async () => {
      // RN learner requesting absolute results with spoofed userId=99
      const res = await assessmentResultGET(
        new NextRequest(
          "http://localhost/api/nexus/strata/assessment/result?fetchtype=absolute&pathway=NCLEX_RN&userId=99&learnerId=99",
          {
            headers: {
              "x-casto-line": "valid-line-42",
              "x-casto-badge": "valid-badge-42",
            },
          }
        )
      );

      assert.equal(res.status, 200);
      assert.ok(!forwardedUrl.includes("userId=99"), "Must strip spoofed userId");
      assert.ok(!forwardedUrl.includes("learnerId=99"), "Must strip spoofed learnerId");

      const body = (await res.json()) as {
        data: {
          totalUsers: number;
          users: Array<{
            userId: number;
            results: Array<{ id: number; segment: string }>;
          }>;
        };
      };

      assert.equal(body.data.totalUsers, 1);
      assert.equal(body.data.users.length, 1);
      assert.equal(body.data.users[0].userId, 42);
      assert.equal(body.data.users[0].results.length, 1);
      assert.equal(body.data.users[0].results[0].segment, "NCLEX_RN");

      // RN-bound learner requesting PN results must be rejected with 403
      const crossPathwayRes = await assessmentResultGET(
        new NextRequest(
          "http://localhost/api/nexus/strata/assessment/result?fetchtype=absolute&pathway=NCLEX_PN",
          {
            headers: {
              "x-casto-line": "valid-line-42",
              "x-casto-badge": "valid-badge-42",
            },
          }
        )
      );
      assert.equal(crossPathwayRes.status, 403);
    }
  );
});

test("Phase J (RES-02): Assessment results GET fails closed on backend 302 redirect", async () => {
  await withMockFetch(
    async (url) => {
      const urlStr = String(url);
      if (urlStr.includes("/api/castoline/system/user/list/current")) {
        return new Response(
          JSON.stringify({ id: 42, email: "rn42@prepford.test", role: "learner" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(null, {
        status: 302,
        headers: { Location: "/web/restoration/lost" },
      });
    },
    async () => {
      const res = await assessmentResultGET(
        new NextRequest(
          "http://localhost/api/nexus/strata/assessment/result?fetchtype=relative&pathway=NCLEX_RN",
          {
            headers: {
              "x-casto-line": "valid-line-42",
              "x-casto-badge": "valid-badge-42",
            },
          }
        )
      );
      assert.equal(res.status, 401);
    }
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. ADJACENT BFF READ ROUTES HARDENED IN PHASE J
// ─────────────────────────────────────────────────────────────────────────────

test("Phase J (ADJ-01): Assessment exam GET requires session for live/diy while keeping catalogue distinct public", async () => {
  const anonLive = await assessmentExamGET(
    new NextRequest("http://localhost/api/nexus/strata/assessment/exam?fetchtype=live")
  );
  assert.equal(anonLive.status, 401);

  const anonDiy = await assessmentExamGET(
    new NextRequest("http://localhost/api/nexus/strata/assessment/exam?fetchtype=diy")
  );
  assert.equal(anonDiy.status, 401);

  await withMockFetch(
    async () =>
      new Response(
        JSON.stringify({
          success: true,
          data: {
            items: [
              {
                id: 10,
                title: "Respiratory",
                assessmentGuidId: NCLEX_RN_CONFIG.assessmentGuidId,
              },
            ],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      ),
    async () => {
      const publicDistinct = await assessmentExamGET(
        new NextRequest(
          `http://localhost/api/nexus/strata/assessment/exam?fetchtype=distinct&identifier=${NCLEX_RN_CONFIG.assessmentGuidId}`
        )
      );
      assert.equal(publicDistinct.status, 200);
    }
  );
});

test("Phase J (ADJ-02): System user GET requires learner session for current and admin role for directory listings", async () => {
  const anonCurrent = await systemUserGET(
    new NextRequest("http://localhost/api/users/user?fetchtype=current")
  );
  assert.equal(anonCurrent.status, 401);

  await withMockFetch(
    async (url) => {
      const urlStr = String(url);
      if (urlStr.includes("/api/castoline/system/user/list/current")) {
        return new Response(
          JSON.stringify({ id: 42, email: "rn42@prepford.test", role: "learner" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({ id: 42, email: "rn42@prepford.test", role: "learner" }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    },
    async () => {
      // Authenticated learner can fetch own current profile
      const learnerCurrent = await systemUserGET(
        new NextRequest("http://localhost/api/users/user?fetchtype=current", {
          headers: {
            "x-casto-line": "valid-line-42",
            "x-casto-badge": "valid-badge-42",
          },
        })
      );
      assert.equal(learnerCurrent.status, 200);

      // Ordinary learner cannot list all system users
      const learnerAbsolute = await systemUserGET(
        new NextRequest("http://localhost/api/users/user?fetchtype=absolute", {
          headers: {
            "x-casto-line": "valid-line-42",
            "x-casto-badge": "valid-badge-42",
          },
        })
      );
      assert.equal(learnerAbsolute.status, 403);
    }
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. HTTPS TRANSPORT GUARD & LOGGING HYGIENE
// ─────────────────────────────────────────────────────────────────────────────

test("Phase J (HTTPS-J-01): Production transport guard accepts https://explicitbackend.com and rejects HTTP", () => {
  assert.equal(
    validateBackendBaseUrl("https://explicitbackend.com/", { isProduction: true }),
    "https://explicitbackend.com"
  );
  assert.equal(
    getBackendTransportStatus("https://explicitbackend.com").productionCompliant,
    true
  );

  assert.throws(
    () => validateBackendBaseUrl("http://explicitbackend.com", { isProduction: true }),
    /prohibited in production/i
  );
  assert.throws(
    () => validateBackendBaseUrl("http://108.61.9.189:8008", { isProduction: true }),
    /prohibited in production/i
  );
  assert.throws(
    () => validateBackendBaseUrl("", { isProduction: true }),
    /not configured/i
  );
});

test("Phase J (LOG-J-01): Hardened BFF read routes never log session tokens, PII, or backend payloads", async () => {
  const capturedLogs: string[] = [];
  const origLog = console.log;
  const origError = console.error;
  console.log = (...args: unknown[]) => capturedLogs.push(args.map(String).join(" "));
  console.error = (...args: unknown[]) => capturedLogs.push(args.map(String).join(" "));

  try {
    await withMockFetch(
      async (url) => {
        const urlStr = String(url);
        if (urlStr.includes("/api/castoline/system/user/list/current")) {
          return new Response(
            JSON.stringify({ id: 42, email: "secret-learner@prepford.test", role: "learner" }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              items: [
                {
                  id: 1,
                  mpesaReceiptNumber: "MPESA-SECRET-999",
                  systemUsers: [
                    { id: 42, email: "secret-learner@prepford.test", phoneNumber: "+254700999888" },
                  ],
                },
              ],
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      },
      async () => {
        await subscriptionPackageGET(
          new NextRequest(
            "http://localhost/api/nexus/dominion/subscription/package?fetchtype=discrete",
            {
              headers: {
                "x-casto-line": "SUPER-SECRET-LINE-TOKEN",
                "x-casto-badge": "SUPER-SECRET-BADGE-TOKEN",
              },
            }
          )
        );
        await assessmentResultGET(
          new NextRequest(
            "http://localhost/api/nexus/strata/assessment/result?fetchtype=relative&pathway=NCLEX_RN",
            {
              headers: {
                "x-casto-line": "SUPER-SECRET-LINE-TOKEN",
                "x-casto-badge": "SUPER-SECRET-BADGE-TOKEN",
              },
            }
          )
        );
      }
    );
  } finally {
    console.log = origLog;
    console.error = origError;
  }

  const combined = capturedLogs.join("\n");
  assert.ok(!combined.includes("SUPER-SECRET-LINE-TOKEN"), "Must never log x-casto-line");
  assert.ok(!combined.includes("SUPER-SECRET-BADGE-TOKEN"), "Must never log x-casto-badge");
  assert.ok(!combined.includes("secret-learner@prepford.test"), "Must never log learner email");
  assert.ok(!combined.includes("MPESA-SECRET-999"), "Must never log payment receipt");
  assert.ok(!combined.includes("+254700999888"), "Must never log phone number");
});
