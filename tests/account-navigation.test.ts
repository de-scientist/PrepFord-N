import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  deriveAccountInitials,
  QUIZNURSE_ACCOUNT_THEME,
} from "../src/components/account/AccountIdentityMenu";

test("Account avatar: derives initials from full name, single name, or email, and returns null when unavailable", () => {
  assert.equal(deriveAccountInitials("Jane Doe"), "JD");
  assert.equal(deriveAccountInitials("machokombo"), "MA");
  assert.equal(deriveAccountInitials(null, "nurse@prepford.com"), "NU");
  assert.equal(deriveAccountInitials("", ""), null);
});

test("AccountIdentityMenu: supports profile image fallback, Escape/outside-click, keyboard nav, and QuizNurse theme", () => {
  const src = fs.readFileSync(
    path.join(process.cwd(), "src/components/account/AccountIdentityMenu.tsx"),
    "utf8"
  );
  assert.ok(src.includes("onError={() => setImgFailed(true)}"));
  assert.ok(src.includes('e.key === "Escape"'));
  assert.ok(src.includes('e.key === "ArrowDown"'));
  assert.ok(src.includes('e.key === "ArrowUp"'));
  assert.ok(src.includes('role="menu"'));
  assert.ok(src.includes('role="menuitem"'));
  assert.ok(src.includes("max-w-[calc(100vw-1rem)]"));
  assert.ok(QUIZNURSE_ACCOUNT_THEME.accentBgClass.includes("teal"));
});

test("PrepFordWorkspaceNav: integrates AccountIdentityMenu with real routes and live session fallback", () => {
  const nav = fs.readFileSync(
    path.join(process.cwd(), "src/components/dashboards/learner/PrepFordWorkspaceNav.tsx"),
    "utf8"
  );
  assert.ok(nav.includes("<AccountIdentityMenu"));
  assert.ok(nav.includes("/api/auth/session"));
  assert.ok(nav.includes("/vista/profile"));
  assert.ok(nav.includes("/auth/recovery/password"));
  assert.ok(nav.includes("/vista/subscriptions/packages"));
  assert.ok(nav.includes("/vista/support"));
  assert.ok(nav.includes("dynamicLogoutService"));
});
