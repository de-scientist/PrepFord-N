import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { ApiError, apiFetch, normalizeApiError } from "../src/lib/api/api/api";
import {
  resolveSafeReturnPath,
  validateEmail,
  validateFullName,
  validatePassword,
} from "../src/lib/auth/authValidation";
import {
  DEFAULT_EXAM_QUESTION_COUNT,
  getRequiredSataSelectionCount,
  validateExactQuestionCount,
  validateSataSelectionCount,
} from "../src/lib/utils/exams/examContract";

const ROOT = path.resolve(process.cwd());

test("Phase K (API-01): ApiError & normalizeApiError handle status codes and sanitize stack traces", () => {
  const err401 = normalizeApiError(new ApiError("Expired", { status: 401 }));
  assert.equal(err401.status, 401);
  assert.equal(err401.requiresAuth, true);
  assert.equal(err401.requiresSubscription, false);

  const err402 = normalizeApiError(new ApiError("Upgrade required", { status: 402 }));
  assert.equal(err402.status, 402);
  assert.equal(err402.requiresSubscription, true);

  const err429 = normalizeApiError(new ApiError("Slow down", { status: 429 }));
  assert.equal(err429.retryable, true);

  const sanitized = normalizeApiError(
    new Error("System.InvalidOperationException: Npgsql.PostgresException at Castoline.Auth()")
  );
  assert.ok(!sanitized.message.includes("Npgsql"));
  assert.ok(!sanitized.message.includes("InvalidOperationException"));
});

test("Phase K (API-02): apiFetch blocks direct external backend URLs", async () => {
  await assert.rejects(
    () => apiFetch("https://explicitbackend.com/api/castoline/auth/login"),
    /Direct backend calls are NOT allowed/
  );
});

test("Phase K (AUTH-01): Full name, email, password, and return-path validation", () => {
  assert.equal(validateFullName("Jane").valid, false);
  assert.equal(validateFullName("A B").valid, false);
  assert.equal(validateFullName("Jordan Taylor").valid, true);
  assert.equal(validateFullName("Mary-Jane O'Connor").valid, true);

  assert.equal(validateEmail("").valid, false);
  assert.equal(validateEmail("notanemail").valid, false);
  assert.equal(validateEmail("user@domain").valid, false);
  assert.equal(validateEmail("nurse@hospital.health").valid, true);
  assert.equal(validateEmail("student@custom-college.edu").valid, true);

  assert.equal(validatePassword("12345").valid, false);
  assert.equal(validatePassword("123456").valid, true);

  assert.equal(resolveSafeReturnPath("/dashboards/nclex-rn"), "/dashboards/nclex-rn");
  assert.equal(resolveSafeReturnPath("//evil.example/phish"), "/pages/entrance");
  assert.equal(resolveSafeReturnPath("https://evil.example"), "/pages/entrance");
  assert.equal(resolveSafeReturnPath("/auth/login"), "/pages/entrance");
});

test("Phase K (AUTH-02): Full-page auth layout suppresses Navbar/Footer and registerService never logs payloads", () => {
  const chromeShell = fs.readFileSync(
    path.join(ROOT, "src/app/(web)/WebChromeShell.tsx"),
    "utf8"
  );
  assert.ok(chromeShell.includes("/auth/login"));
  assert.ok(chromeShell.includes("/auth/register"));

  const regService = fs.readFileSync(
    path.join(ROOT, "src/lib/services/auth/registerService.ts"),
    "utf8"
  );
  assert.ok(!regService.includes("console.log("), "registerService must not log credentials");
});

test("Phase K (EXAM-01): Default 50 question count, exact count validation, and SATA selection validation", () => {
  assert.equal(DEFAULT_EXAM_QUESTION_COUNT, 50);

  assert.equal(validateExactQuestionCount("50", 100).valid, true);
  assert.equal(validateExactQuestionCount("50", 100).count, 50);
  assert.equal(validateExactQuestionCount("0", 100).valid, false);
  assert.equal(validateExactQuestionCount("12.5", 100).valid, false);
  assert.equal(validateExactQuestionCount("120", 100).valid, false);

  assert.equal(getRequiredSataSelectionCount({ exactSelectionCount: 3 }), 3);
  assert.equal(getRequiredSataSelectionCount({ minSelections: 2, maxSelections: 2 }), 2);
  assert.equal(getRequiredSataSelectionCount({ minSelections: 1, maxSelections: 4 }), null);

  assert.equal(validateSataSelectionCount(2, 3).valid, false);
  assert.equal(validateSataSelectionCount(3, 3).valid, true);
  assert.equal(validateSataSelectionCount(1, null).valid, true);
});

test("Phase K (UI-01): RN & PN dashboard layouts fix dark-mode contrast regression", () => {
  const rnLayout = fs.readFileSync(
    path.join(ROOT, "src/app/dashboards/nclex-rn/layout.tsx"),
    "utf8"
  );
  const pnLayout = fs.readFileSync(
    path.join(ROOT, "src/app/dashboards/nclex-pn/layout.tsx"),
    "utf8"
  );
  assert.ok(!rnLayout.includes("dark:bg-blue-100"));
  assert.ok(!pnLayout.includes("dark:bg-blue-100"));
  assert.ok(
    rnLayout.includes("bg-background") || rnLayout.includes("dark:bg-[#0B1220]") || rnLayout.includes("dark:bg-slate-950")
  );
  assert.ok(
    pnLayout.includes("bg-background") || pnLayout.includes("dark:bg-[#0B1220]") || pnLayout.includes("dark:bg-slate-950")
  );
});
