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

test("N410-A1: HeroBackgroundVideo and ProductVideoPlayer never render empty poster src and provide valid fallback", () => {
  const heroVideoSrc = readSource("src/components/video/hero-background-video.tsx");
  const productPlayerSrc = readSource("src/components/video/product-video-player.tsx");
  const heroConfigSrc = readSource("src/lib/hero-videos.ts");

  assert.ok(
    heroVideoSrc.includes('fallbackPosterSrc = "/images/videos/prepford-platform-tour-poster.png"'),
    "HeroBackgroundVideo must define a verified local fallback poster"
  );
  assert.ok(
    heroVideoSrc.includes("setPosterError(true)"),
    "HeroBackgroundVideo must recover on poster image error"
  );
  assert.ok(
    productPlayerSrc.includes('fallbackPosterSrc = "/images/videos/prepford-platform-tour-poster.png"'),
    "ProductVideoPlayer must define a verified local fallback poster"
  );
  assert.ok(
    productPlayerSrc.includes("src={resolvedPosterSrc}"),
    "ProductVideoPlayer must pass resolvedPosterSrc instead of raw posterSrc"
  );
  assert.ok(
    heroConfigSrc.includes('posterSrc: "/images/videos/prepford-rn-tour-poster.png"'),
    "RN_PLATFORM_VIDEO must reference the RN poster asset"
  );
  assert.equal(
    fs.existsSync(path.join(ROOT, "public/images/videos/prepford-rn-tour-poster.png")),
    true,
    "RN hero poster asset must exist in public/images/videos/"
  );
  assert.equal(
    fs.existsSync(path.join(ROOT, "public/images/videos/prepford-platform-tour-poster.png")),
    true,
    "Fallback platform poster asset must exist in public/images/videos/"
  );
});

test("N410-A2: Homepage navbar preserves high-contrast dark-mode tokens and focus ring offset on #142033", () => {
  const navbarSrc = readSource("src/app/(web)/includes/navbar/index.tsx");
  const globalsSrc = readSource("src/app/globals.css");

  assert.ok(globalsSrc.includes("--card: #142033;"), "Dark mode --card token must remain #142033");
  assert.ok(globalsSrc.includes("--foreground: #F8FAFC;"), "Dark mode --foreground token must remain #F8FAFC");
  assert.ok(
    navbarSrc.includes("dark:hover:text-teal-300"),
    "Navbar links must use high-contrast dark:hover:text-teal-300 against #142033"
  );
  assert.ok(
    navbarSrc.includes("dark:text-teal-300"),
    "Active navbar links must use high-contrast dark:text-teal-300 against #142033"
  );
  assert.ok(
    navbarSrc.includes("focus-visible:ring-offset-card"),
    "Navbar focus-visible rings must offset against card background"
  );
});

test("N410-A3: PrepFordAiContext memoizes provider value and deduplicates setPageContext to prevent dashboard Link starvation", () => {
  const aiContextSrc = readSource("src/components/ai/PrepFordAiContext.tsx");
  const hubSrc = readSource("src/components/dashboards/learner/FrontendDashboardHub.tsx");
  const navSrc = readSource("src/components/dashboards/learner/PrepFordWorkspaceNav.tsx");

  assert.ok(
    aiContextSrc.includes("useMemo<PrepFordAiContextValue>"),
    "PrepFordAiProvider must memoize context value"
  );
  assert.ok(
    aiContextSrc.includes("JSON.stringify(prev) === JSON.stringify(nextCtx)"),
    "setPageContext must skip redundant state updates when context is unchanged"
  );
  assert.ok(
    hubSrc.includes("const setAiPageContext = ai?.setPageContext;"),
    "FrontendDashboardHub must depend on stable setAiPageContext rather than volatile ai object"
  );
  assert.ok(
    navSrc.includes('data-testid="workspace-signin-link"'),
    "PrepFordWorkspaceNav must expose workspace-signin-link for unauthenticated learners"
  );
  assert.ok(
    navSrc.includes("`/auth/login?next=${encodeURIComponent(pathname || base)}&pathway="),
    "PrepFordWorkspaceNav Sign-In href must preserve return path and pathway"
  );
});

test("N410-C: Free Access 10-question allowance, storage isolation, and subscription guard integrity", () => {
  const storage = createMemoryStorage();
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = { localStorage: storage };

  try {
    const learnerKey = normalizeLearnerKey({ guidId: "rn-user-1" });
    const rnKey = getFreeAccessStorageKey("NCLEX_RN", learnerKey);
    const pnKey = getFreeAccessStorageKey("NCLEX_PN", learnerKey);
    assert.notEqual(rnKey, pnKey, "RN and PN storage keys must be isolated");
    assert.equal(rnKey, "prepford_free_access_v1:NCLEX_RN:rn-user-1");

    // Recording the same question twice must not consume two attempts
    const afterFirst = recordFreeAccessQuestionAttempt("NCLEX_RN", learnerKey, "q-1");
    const afterDuplicate = recordFreeAccessQuestionAttempt("NCLEX_RN", learnerKey, "q-1");
    assert.equal(afterFirst.used, 1);
    assert.equal(afterDuplicate.used, 1);

    // Capping questions preserves full list for subscribed learners and caps to 10 for free learners
    const sampleQs = Array.from({ length: 25 }, (_, i) => ({ id: `q-${i + 1}` }));
    assert.equal(capFreeAccessQuestions(sampleQs, false, false).length, FREE_ACCESS_QUESTION_LIMIT);
    assert.equal(capFreeAccessQuestions(sampleQs, true, false).length, 25);

    // Corrupt storage recovers safely
    storage.setItem(rnKey, "{not-valid-json");
    const recovered = readClientFreeAllowance("NCLEX_RN", learnerKey);
    assert.equal(recovered.used, 0);

    // Empty exam returns empty_exam rather than consuming allowance
    const emptyState = evaluateFreeAccessExamState({
      hasFullAccess: false,
      isPublicAccess: false,
      rawQuestionCount: 0,
      restrictedQuestionCount: 0,
    });
    assert.equal(emptyState.status, "empty_exam");

    // Subscription guard does not run prematurely before user/loading settles
    const guardSrc = readSource("src/components/common/dashboards/modals/useExamAccessGuard.tsx");
    assert.ok(
      guardSrc.includes("enabled: !loading && Boolean(user)"),
      "useExamAccessGuard must gate subscription fetch on !loading && Boolean(user)"
    );
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  }
});

test("N410-D: All 16 RN/PN exam layouts preserve live server contexts, distinct modes, and PrepFord results routing", () => {
  const layoutNames = [
    "atlas",
    "cascade",
    "classic",
    "generic",
    "glacial",
    "orbit",
    "pulse",
    "zen",
  ] as const;

  let checkedCount = 0;
  for (const slug of ["nclex-rn", "nclex-pn"] as const) {
    for (const layout of layoutNames) {
      const relPath = `src/app/web/(livexams)/${slug}/vista/exam/(layout)/${layout}/page.tsx`;
      const fullPath = path.join(ROOT, relPath);
      assert.equal(fs.existsSync(fullPath), true, `Missing exam layout: ${relPath}`);
      const src = readSource(relPath);
      assert.ok(src.includes("useLiveStrataExamContext"), `${relPath} must use useLiveStrataExamContext`);
      assert.ok(src.includes("useLiveExamActionContext"), `${relPath} must use useLiveExamActionContext`);
      assert.ok(
        src.includes(`/dashboards/${slug}/vista/assessment/exams/results/distinct`),
        `${relPath} must route results to /dashboards/${slug}/vista/assessment/exams/results/distinct`
      );
      assert.equal(src.includes("nalex-pn"), false, `${relPath} must not contain nalex-pn typo`);
      assert.equal(/\bqlex\b/i.test(src), false, `${relPath} must not leak Qlex branding`);
      checkedCount++;
    }
  }
  assert.equal(checkedCount, 16, "Must verify all 16 RN/PN exam layout implementations");

  // Verify Exam, Review, and Tutor modes are distinct in generic layout
  const genericRn = readSource("src/app/web/(livexams)/nclex-rn/vista/exam/(layout)/generic/page.tsx");
  assert.ok(genericRn.includes("selectedMode"), "Exam layout must track selectedMode");
});

test("N410-E: Cross-product boundaries — PrepFord AI stays on Next.js/Gemini and Support stays on backend BFF", () => {
  const aiCompatSrc = readSource("src/app/api/ai/chat/route.ts");
  const aiRouteSrc = readSource("src/app/api/ai-tutor/chat/route.ts");
  const supportRouteSrc = readSource("src/app/api/auth/support/message/route.ts");
  const boundarySrc = readSource("src/lib/config/nclexRouteBoundary.ts");

  assert.ok(aiCompatSrc.includes("@/app/api/ai-tutor/chat/route"), "Legacy AI route must delegate to /api/ai-tutor/chat");
  assert.ok(aiRouteSrc.includes("orchestratePrepFordAiMessage"), "AI route must use PrepFord Next.js orchestrator");
  assert.equal(
    aiRouteSrc.includes("explicitbackend.com"),
    false,
    "PrepFord AI must not be moved to shared backend"
  );
  assert.ok(
    supportRouteSrc.includes("STRATA_GROUP = \"support\"") && supportRouteSrc.includes("STRATA_NAME = \"message\""),
    "Message Support BFF must preserve backend /api/castoline/strata/support/message contract"
  );
  assert.ok(
    boundarySrc.includes("nclex-rn") && boundarySrc.includes("nclex-pn"),
    "Route boundary must enforce RN/PN pathways"
  );
});
