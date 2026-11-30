import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const fileExists = (rel: string) => fs.existsSync(path.join(root, rel));
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

test("Gate A: Full-Section Continuous Video Background Specification", () => {
  // 1. Verify HeroBackgroundVideo component structure and layering
  const heroVideoCode = read("src/components/video/hero-background-video.tsx");
  assert.match(heroVideoCode, /absolute inset-0/);
  assert.match(heroVideoCode, /object-cover/);
  assert.match(heroVideoCode, /linear-gradient\(90deg,rgba\(14,30,54,0.96\)_0%/);
  assert.match(heroVideoCode, /rgba\(20,43,74,0.10\)_100%/);
  assert.match(heroVideoCode, /subscribeReducedMotion/);
  assert.match(heroVideoCode, /muted/);
  assert.match(heroVideoCode, /loop/);
  assert.match(heroVideoCode, /playsInline/);
  assert.match(heroVideoCode, /autoPlay/);

  // 2. Homepage Hero
  const homeHeroCode = read("src/components/home/hero-section.tsx");
  assert.match(homeHeroCode, /<HeroBackgroundVideo/);
  assert.match(homeHeroCode, /HOME_PLATFORM_VIDEO/);
  assert.match(homeHeroCode, /home-hero-background-video/);
  assert.doesNotMatch(homeHeroCode, /Watch Platform Tour/i);
  assert.match(homeHeroCode, /Explore NCLEX-RN/);
  assert.match(homeHeroCode, /Explore NCLEX-PN/);

  // 3. NCLEX-RN Hero
  const rnCode = read("src/app/(web)/nclex-rn/page-client.tsx");
  assert.match(rnCode, /<HeroBackgroundVideo/);
  assert.match(rnCode, /RN_PLATFORM_VIDEO/);
  assert.match(rnCode, /rn-hero-background-video/);
  assert.doesNotMatch(rnCode, /Watch Platform Tour/i);
  assert.match(rnCode, /Go to RN Learner Dashboard/);
  assert.match(rnCode, /Explore RN Study Plans/);

  // 4. NCLEX-PN Hero
  const pnCode = read("src/app/(web)/nclex-pn/page-client.tsx");
  assert.match(pnCode, /<HeroBackgroundVideo/);
  assert.match(pnCode, /PN_PLATFORM_VIDEO/);
  assert.match(pnCode, /pn-hero-background-video/);
  assert.doesNotMatch(pnCode, /Watch Platform Tour/i);
  assert.match(pnCode, /Go to PN Learner Dashboard/);
  assert.match(pnCode, /Explore PN Study Plans/);
});

test("Gate B: Backend-Driven Subscription Cards Integration", () => {
  // 1. SubscriptionItem component exists and handles backend responses
  assert.equal(fileExists("src/app/(web)/pages/subscription/item/SubscriptionItem.tsx"), true);
  const subItemCode = read("src/app/(web)/pages/subscription/item/SubscriptionItem.tsx");
  assert.match(subItemCode, /useDistinctDominionSubscriptionItems/);
  assert.match(subItemCode, /formatSubscriptionAmount/);
  assert.match(subItemCode, /formatSubscriptionDuration/);
  assert.match(subItemCode, /isLoading/);
  assert.match(subItemCode, /refetch/);

  // 2. Hook has loading, error, and status validation
  const hookCode = read("src/lib/hooks/nexus/subscription/items/distinct/useDistinctDominionSubscriptionItems.tsx");
  assert.match(hookCode, /isPublishedDominionItem/);
  assert.match(hookCode, /isLoading/);
  assert.match(hookCode, /refetch/);

  // 3. NCLEX-RN page renders SubscriptionItem for RN plans
  const rnCode = read("src/app/(web)/nclex-rn/page-client.tsx");
  assert.match(rnCode, /<SubscriptionItem/);
  assert.match(rnCode, /parentName="NCLEX_RN"/);
  assert.match(rnCode, /dashboardName="nclex-rn"/);

  // 4. NCLEX-PN page renders SubscriptionItem for PN plans
  const pnCode = read("src/app/(web)/nclex-pn/page-client.tsx");
  assert.match(pnCode, /<SubscriptionItem/);
  assert.match(pnCode, /parentName="NCLEX_PN"/);
  assert.match(pnCode, /dashboardName="nclex-pn"/);

  // 5. Authoritative catalogue page renders live subscription items
  const catCode = read("src/app/(web)/pages/subscriptions/page.tsx");
  assert.match(catCode, /<SubscriptionItem/);
  assert.match(catCode, /parentName="NCLEX_RN"/);
  assert.match(catCode, /parentName="NCLEX_PN"/);
});

test("Gate B: Backend-Driven Subjects & Examinations Integration", () => {
  // 1. useDistinctStrataExams hook has loading, error, refetch, and status validation
  const examsHookCode = read("src/lib/hooks/nexus/strata/assessment/learning/exams/distinct/useDistinctStrataExams.tsx");
  assert.match(examsHookCode, /isPublishedStrataExam/);
  assert.match(examsHookCode, /isLoading/);
  assert.match(examsHookCode, /refetch/);
  assert.match(examsHookCode, /INACTIVE_STATUSES/);

  // 2. useDistinctStrataSubjects hook has loading, error, refetch, and status validation
  const subjectsHookCode = read("src/lib/hooks/nexus/strata/learning/subjects/distinct/useDistinctStrataSubjects.tsx");
  assert.match(subjectsHookCode, /isPublishedStrataSubject/);
  assert.match(subjectsHookCode, /isLoading/);
  assert.match(subjectsHookCode, /refetch/);
  assert.match(subjectsHookCode, /INACTIVE_STATUSES/);

  // 3. BackendLearningCatalogue component exists and connects to both hooks
  assert.equal(fileExists("src/components/catalogue/BackendLearningCatalogue.tsx"), true);
  const catComponent = read("src/components/catalogue/BackendLearningCatalogue.tsx");
  assert.match(catComponent, /useDistinctStrataExams/);
  assert.match(catComponent, /useDistinctStrataSubjects/);
  assert.match(catComponent, /exams-loading-skeleton/);
  assert.match(catComponent, /exams-error-state/);
  assert.match(catComponent, /exams-empty-state/);

  // 4. NCLEX-RN renders BackendLearningCatalogue
  const rnCode = read("src/app/(web)/nclex-rn/page-client.tsx");
  assert.match(rnCode, /<BackendLearningCatalogue/);
  assert.match(rnCode, /pathway="NCLEX_RN"/);

  // 5. NCLEX-PN renders BackendLearningCatalogue
  const pnCode = read("src/app/(web)/nclex-pn/page-client.tsx");
  assert.match(pnCode, /<BackendLearningCatalogue/);
  assert.match(pnCode, /pathway="NCLEX_PN"/);
});

test("Gate C: Light Mode by Default and Functional Navbar Theme Toggle", () => {
  // 1. globals.css has light variables as root and dark variables exclusively under html.dark, .dark
  const cssCode = read("src/app/globals.css");
  assert.doesNotMatch(cssCode, /@media \(prefers-color-scheme: dark\)/);
  assert.match(cssCode, /html\.dark,\s*\.dark/);
  assert.match(cssCode, /@custom-variant dark/);

  // 2. PanelThemeContext defaults global to 'light'
  const themeContext = read("src/lib/contexts/panel/layout/theme/PanelThemeContext.tsx");
  assert.match(themeContext, /global: "light"/);
  assert.match(themeContext, /toggleTheme/);

  // 3. Root layout has anti-flash script and suppressHydrationWarning
  const rootLayout = read("src/app/layout.tsx");
  assert.match(rootLayout, /suppressHydrationWarning/);
  assert.match(rootLayout, /localStorage\.getItem\('theme'\)/);

  // 4. ThemeToggleButton exists and calls toggleTheme
  assert.equal(fileExists("src/components/common/ThemeToggleButton.tsx"), true);
  const toggleBtn = read("src/components/common/ThemeToggleButton.tsx");
  assert.match(toggleBtn, /useThemeContext/);
  assert.match(toggleBtn, /toggleTheme\("global"\)/);
  assert.match(toggleBtn, /Switch to light mode/);
  assert.match(toggleBtn, /Switch to dark mode/);

  // 5. Navbar renders ThemeToggleButton
  const navbar = read("src/app/(web)/includes/navbar/index.tsx");
  assert.match(navbar, /<ThemeToggleButton/);
  assert.match(navbar, /import ThemeToggleButton/);
});
