import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { resolvePostLoginDestination } from "../src/lib/auth/authValidation";

test("Login pathway: RN and PN selections route directly to respective dashboards without entrance screen", () => {
  const rn = resolvePostLoginDestination({
    selectedPathway: "NCLEX_RN",
    explicitReturnPath: null,
    sessionData: { logged_in: true, data: { id: 1, email: "learner@example.com" } },
  });
  assert.equal(rn.allowed, true);
  assert.equal(rn.destination, "/dashboards/nclex-rn");
  assert.equal(rn.authorizedPathway, "NCLEX_RN");

  const pn = resolvePostLoginDestination({
    selectedPathway: "NCLEX_PN",
    explicitReturnPath: "/pages/entrance",
    sessionData: { logged_in: true, data: { id: 1, email: "learner@example.com" } },
  });
  assert.equal(pn.allowed, true);
  assert.equal(pn.destination, "/dashboards/nclex-pn");
  assert.equal(pn.authorizedPathway, "NCLEX_PN");
});

test("Login pathway: preserves safe explicit return path and blocks open redirects", () => {
  const explicit = resolvePostLoginDestination({
    selectedPathway: "NCLEX_PN",
    explicitReturnPath: "/dashboards/nclex-pn/vista/assessment/exams/progress/absolute",
    sessionData: { logged_in: true, user: { guidId: "abc" } },
  });
  assert.equal(explicit.allowed, true);
  assert.equal(explicit.destination, "/dashboards/nclex-pn/vista/assessment/exams/progress/absolute");

  const unsafe = resolvePostLoginDestination({
    selectedPathway: "NCLEX_RN",
    explicitReturnPath: "//evil.example/phish",
    sessionData: { logged_in: true, data: { id: 1 } },
  });
  assert.equal(unsafe.allowed, true);
  assert.equal(unsafe.destination, "/dashboards/nclex-rn");
});

test("Login pathway: blocks unauthorized pathway selection when backend declares conflicting pathway or entitlement", () => {
  const singleMismatch = resolvePostLoginDestination({
    selectedPathway: "NCLEX_PN",
    sessionData: { logged_in: true, data: { id: 1, programId: 8 } },
  });
  assert.equal(singleMismatch.allowed, false);
  assert.equal(singleMismatch.authorizedPathway, "NCLEX_RN");
  assert.ok(singleMismatch.error?.includes("NCLEX-RN"));

  const entitlementMismatch = resolvePostLoginDestination({
    selectedPathway: "NCLEX_RN",
    sessionData: {
      logged_in: true,
      data: { id: 2, entitledPathways: ["NCLEX_PN"] },
    },
  });
  assert.equal(entitlementMismatch.allowed, false);
  assert.equal(entitlementMismatch.authorizedPathway, "NCLEX_PN");
});

test("Login pathway: fails closed when session cannot be verified", () => {
  const unverified = resolvePostLoginDestination({
    selectedPathway: "NCLEX_RN",
    sessionData: { logged_in: false },
  });
  assert.equal(unverified.allowed, false);
  assert.equal(unverified.authorizedPathway, null);
});

test("Login UI: integrates NCLEX-RN / NCLEX-PN radiogroup and removes default /pages/entrance redirect", () => {
  const loginSrc = fs.readFileSync(
    path.join(process.cwd(), "src/app/(web)/auth/login/page.tsx"),
    "utf8"
  );
  assert.ok(loginSrc.includes('role="radiogroup"'));
  assert.ok(loginSrc.includes("NCLEX-RN"));
  assert.ok(loginSrc.includes("NCLEX-PN"));
  assert.ok(loginSrc.includes("resolvePostLoginDestination"));
  assert.equal(loginSrc.includes('DEFAULT_LANDING_PATH = "/pages/entrance"'), false);
});
