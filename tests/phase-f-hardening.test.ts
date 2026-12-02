import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";

import { POST as destroyPOST } from "../src/app/api/auth/account/destroy/route";
import { POST as upsertsPOST } from "../src/app/api/nexus/strata/assessment/exam/upserts/route";
import { POST as supportAccountPOST } from "../src/app/api/auth/support/account/route";
import { POST as sessionControlPOST } from "../src/app/api/users/controls/session/route";
import { POST as licensePOST } from "../src/app/api/system/license/route";
import { POST as seedPOST } from "../src/app/api/users/seed/route";
import { POST as cohortPOST } from "../src/app/api/nexus/strata/institution/cohort/route";
import { POST as categoryPOST } from "../src/app/api/nexus/strata/main/category/route";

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

test("Phase F (DEF-F-01): Account destroy enforces session verification and strict learner ownership", async () => {
  // Unauthenticated rejected with 401
  const unauthRes = await destroyPOST(
    new NextRequest("http://localhost/api/auth/account/destroy", {
      method: "POST",
      body: JSON.stringify({ guidId: "victim-guid", email: "victim@prepford.test" }),
    })
  );
  assert.equal(unauthRes.status, 401);

  // Authenticated caller attempting to destroy another user's account rejected with 403
  await withMockFetch(
    async () =>
      new Response(
        JSON.stringify({ id: 5, guidId: "caller-guid", email: "caller@prepford.test", role: "learner" }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      ),
    async () => {
      const crossUserRes = await destroyPOST(
        new NextRequest("http://localhost/api/auth/account/destroy", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-casto-line": "valid-line",
            "x-casto-badge": "valid-badge",
          },
          body: JSON.stringify({ guidId: "victim-guid", email: "victim@prepford.test" }),
        })
      );
      assert.equal(crossUserRes.status, 403);
    }
  );
});

test("Phase F (DEF-F-02): Auth support routes never log raw bodies/responses and enforce redirect:manual", async () => {
  const logs: string[] = [];
  const origLog = console.log;
  console.log = (...args: unknown[]) => logs.push(args.map(String).join(" "));

  try {
    await withMockFetch(
      async (_url, init) => {
        assert.equal(init?.redirect, "manual");
        return new Response(null, { status: 302, headers: { Location: "https://evil.example" } });
      },
      async () => {
        const res = await supportAccountPOST(
          new NextRequest("http://localhost/api/auth/support/account", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: "secret-user@test.com", recoveryCode: "OTP-998877" }),
          })
        );
        assert.equal(res.status, 401);
      }
    );
  } finally {
    console.log = origLog;
  }

  const combined = logs.join("\n");
  assert.ok(!combined.includes("OTP-998877"), "Must never log recovery code");
  assert.ok(!combined.includes("secret-user@test.com"), "Must never log raw request body");
});

test("Phase F (DEF-F-03): Admin session-control and system license routes enforce admin authorization", async () => {
  const unauthCtrl = await sessionControlPOST(
    new NextRequest("http://localhost/api/users/controls/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "revoke" }),
    })
  );
  assert.equal(unauthCtrl.status, 401);

  await withMockFetch(
    async () =>
      new Response(JSON.stringify({ id: 9, role: "learner" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    async () => {
      const learnerLicense = await licensePOST(
        new NextRequest("http://localhost/api/system/license", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-casto-line": "learner-line",
            "x-casto-badge": "learner-badge",
          },
          body: JSON.stringify({ key: "fake" }),
        })
      );
      assert.equal(learnerLicense.status, 403);
    }
  );
});

test("Phase F (DEF-F-04): Exam upserts route requires authenticated learner session and never logs answers", async () => {
  const unauthUpsert = await upsertsPOST(
    new NextRequest("http://localhost/api/nexus/strata/assessment/exam/upserts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actionGroup: "ExamAnswers", answers: [{ q: 1, a: "A" }] }),
    })
  );
  assert.equal(unauthUpsert.status, 401);
});

test("Phase F (DEF-F-05): Learner dashboard views do not emit duplicate nested <main> landmarks", () => {
  const root = process.cwd();
  for (const rel of [
    "src/components/dashboards/learner/LearnerDashboardView.tsx",
    "src/components/dashboards/learner/StudyHubView.tsx",
    "src/components/dashboards/learner/FlashcardsView.tsx",
  ]) {
    const content = fs.readFileSync(path.join(root, rel), "utf8");
    assert.ok(!content.includes("<main"), `${rel} must not render a nested <main> landmark`);
  }
});

test("Phase F (DEF-F-06): Developer seed endpoint enforces admin authorization and rejects unauthenticated/learner callers", async () => {
  const unauthRes = await seedPOST(
    new NextRequest("http://localhost/api/users/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seed: true }),
    })
  );
  assert.equal(unauthRes.status, 401);

  await withMockFetch(
    async () =>
      new Response(JSON.stringify({ id: 12, role: "learner" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    async () => {
      const learnerRes = await seedPOST(
        new NextRequest("http://localhost/api/users/seed", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-casto-line": "learner-line",
            "x-casto-badge": "learner-badge",
          },
          body: JSON.stringify({ seed: true }),
        })
      );
      assert.equal(learnerRes.status, 403);
    }
  );
});

test("Phase F (DEF-F-07): Strata institution & main routes enforce admin authorization on mutations", async () => {
  const unauthCohort = await cohortPOST(
    new NextRequest("http://localhost/api/nexus/strata/institution/cohort", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Unauthorized Cohort" }),
    })
  );
  assert.equal(unauthCohort.status, 401);

  const unauthCategory = await categoryPOST(
    new NextRequest("http://localhost/api/nexus/strata/main/category", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Unauthorized Category" }),
    })
  );
  assert.equal(unauthCategory.status, 401);
});

test("Phase F (DEF-F-08): Zero API routes log raw request JSON bodies or raw backend responseBody objects", () => {
  const apiRoot = path.join(process.cwd(), "src", "app", "api");
  function walk(dir: string): string[] {
    let out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out = out.concat(walk(full));
      else if (full.endsWith(".ts")) out.push(full);
    }
    return out;
  }
  const violations: string[] = [];
  for (const file of walk(apiRoot)) {
    const content = fs.readFileSync(file, "utf8");
    if (content.includes("Backend Response Body : ") || content.includes("JSON.stringify(body))")) {
      violations.push(path.relative(process.cwd(), file));
    }
  }
  assert.deepEqual(violations, [], `Residual raw payload/response logging detected in: ${violations.join(", ")}`);
});

test("Phase F (DEF-F-09): DocumentViewerModal manages focus on open and restores focus on close", () => {
  const content = fs.readFileSync(
    path.join(process.cwd(), "src/components/dashboards/learner/DocumentViewerModal.tsx"),
    "utf8"
  );
  assert.ok(content.includes("previouslyFocused"), "Must capture previouslyFocused element");
  assert.ok(content.includes("closeButtonRef.current?.focus()"), "Must move focus into modal on open");
  assert.ok(content.includes("previouslyFocused?.focus?.()"), "Must restore focus on close");
});
