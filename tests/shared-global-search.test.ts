import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  buildSeekHref,
  PREPFORD_SEEK_THEME,
  QUIZNURSE_SEEK_THEME,
  resolveSeekDashboard,
  SEEK_EXAM_MODES,
} from "../src/components/search/seekBrandConfig";

test("Shared Global Search: resolves RN and PN pathway-aware destinations accurately", () => {
  assert.equal(
    resolveSeekDashboard({ guidId: "1", name: "Cardiology", programName: "NCLEX RN" }),
    "nclex-rn"
  );
  assert.equal(
    resolveSeekDashboard({ guidId: "2", name: "Fundamentals", programName: "NCLEX PN" }),
    "nclex-pn"
  );
  assert.equal(
    buildSeekHref("exam", { guidId: "ex-1", name: "MedSurg", segment: "NCLEX_PN" }, "Exam"),
    "/web/nclex-pn/vista/exam/generic?mode=Exam&identifier=ex-1"
  );
  assert.equal(
    buildSeekHref(
      "question",
      { guidId: "q-1", examGuidId: "ex-1", name: "Q1", programName: "NCLEX RN" },
      "Practice"
    ),
    "/web/nclex-rn/vista/exam/generic?mode=Practice&identifier=ex-1&target=q-1"
  );
  assert.ok(SEEK_EXAM_MODES.includes("Practice"));
  assert.ok(SEEK_EXAM_MODES.includes("Exam"));
});

test("Shared Global Search: PrepFord and QuizNurse themes remain strictly isolated", () => {
  assert.equal(PREPFORD_SEEK_THEME.brandName, "PrepFord");
  assert.ok(PREPFORD_SEEK_THEME.primaryButtonClass.includes("#0A6265"));
  assert.equal(QUIZNURSE_SEEK_THEME.brandName, "QuizNurse");
  assert.ok(QUIZNURSE_SEEK_THEME.primaryButtonClass.includes("indigo-600"));
  assert.equal(QUIZNURSE_SEEK_THEME.primaryButtonClass.includes("#0A6265"), false);
});

test("Shared Global Search: SeekModal, pages/seek, and PrepFordWorkspaceNav share SeekResultCard", () => {
  const modal = fs.readFileSync(
    path.join(process.cwd(), "src/components/common/modals/seek/SeekModal.tsx"),
    "utf8"
  );
  const page = fs.readFileSync(
    path.join(process.cwd(), "src/app/(web)/pages/seek/page.tsx"),
    "utf8"
  );
  const nav = fs.readFileSync(
    path.join(process.cwd(), "src/components/dashboards/learner/PrepFordWorkspaceNav.tsx"),
    "utf8"
  );
  assert.ok(modal.includes("<SeekResultCard"));
  assert.ok(modal.includes("PREPFORD_SEEK_THEME"));
  assert.ok(page.includes("<SeekResultCard"));
  assert.ok(page.includes("PREPFORD_SEEK_THEME"));
  assert.ok(nav.includes("<SeekModal"));
});
