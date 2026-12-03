import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { BRAND } from "../src/lib/brand.ts";
import {
  HOME_PLATFORM_VIDEO,
  RN_PLATFORM_VIDEO,
  PN_PLATFORM_VIDEO,
} from "../src/lib/hero-videos.ts";
import { STUDY_GUIDE_CATEGORIES } from "../src/lib/study-guide-data.ts";
import { PRODUCTS, getProductById } from "../src/lib/products.ts";
import {
  ACTIVE_NCLEX_DASHBOARDS,
  ACTIVE_NCLEX_SEGMENTS,
  isExcludedNonNclexPath,
} from "../src/lib/config/nclexRouteBoundary.ts";

const root = process.cwd();
const fileExists = (rel: string) => fs.existsSync(path.join(root, rel));
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

test("Parity Check 1: Brand configuration and visual identity", () => {
  assert.equal(BRAND.name, "PrepFord NCLEX");
  assert.equal(BRAND.fullName, "PrepFord NCLEX");
  assert.equal(BRAND.logo.assetPath, "/prepford-logo.png");
  assert.equal(fileExists("public/prepford-logo.png"), true);
  assert.equal(fileExists("public/prepford-logo.jpg"), true);
});

test("Parity Check 2: Hero video and media assets complete migration", () => {
  // Platform tour media
  assert.equal(fileExists(`public${HOME_PLATFORM_VIDEO.mp4Src}`), true);
  assert.equal(fileExists(`public${HOME_PLATFORM_VIDEO.webmSrc}`), true);
  assert.equal(fileExists(`public${HOME_PLATFORM_VIDEO.captionsSrc}`), true);
  assert.equal(fileExists(`public${HOME_PLATFORM_VIDEO.posterSrc}`), true);

  // RN tour media
  assert.equal(fileExists(`public${RN_PLATFORM_VIDEO.mp4Src}`), true);
  assert.equal(fileExists(`public${RN_PLATFORM_VIDEO.webmSrc}`), true);
  assert.equal(fileExists(`public${RN_PLATFORM_VIDEO.captionsSrc}`), true);
  assert.equal(fileExists(`public${RN_PLATFORM_VIDEO.posterSrc}`), true);

  // PN tour media
  assert.equal(fileExists(`public${PN_PLATFORM_VIDEO.mp4Src}`), true);
  assert.equal(fileExists(`public${PN_PLATFORM_VIDEO.webmSrc}`), true);
  assert.equal(fileExists(`public${PN_PLATFORM_VIDEO.captionsSrc}`), true);
  assert.equal(fileExists(`public${PN_PLATFORM_VIDEO.posterSrc}`), true);

  // Illustrations
  assert.equal(fileExists("public/images/illustrations/prepford-rn-pathway-card.png"), true);
  assert.equal(fileExists("public/images/illustrations/prepford-pn-pathway-card.png"), true);
  assert.equal(fileExists("public/images/illustrations/prepford-ehr-unfolding-case.png"), true);
  assert.equal(fileExists("public/images/illustrations/prepford-clinical-decision-making.png"), true);
  assert.equal(fileExists("public/images/illustrations/prepford-pathophysiology-rationales.png"), true);
  assert.equal(fileExists("public/images/illustrations/prepford-readiness-analytics.png"), true);
});

test("Parity Check 3: Homepage parity sections exist and reference correct components", () => {
  assert.equal(fileExists("src/components/home/hero-section.tsx"), true);
  assert.equal(fileExists("src/components/home/exam-pathway-cards.tsx"), true);
  assert.equal(fileExists("src/components/home/question-learning-showcase.tsx"), true);
  assert.equal(fileExists("src/components/home/study-guide-preview.tsx"), true);
  assert.equal(fileExists("src/components/home/testimonials-preview.tsx"), true);
  assert.equal(fileExists("src/components/home/final-cta.tsx"), true);

  const homeClient = read("src/app/(web)/pages/home/home.tsx");
  assert.match(homeClient, /<HeroSection/);
  assert.match(homeClient, /<ExamPathwayCards/);
  assert.match(homeClient, /<QuestionLearningShowcase/);
  assert.match(homeClient, /<StudyGuidePreview/);
  assert.match(homeClient, /<TestimonialsPreview/);
  assert.match(homeClient, /<FinalCTA/);
});

test("Parity Check 4: NCLEX-RN and NCLEX-PN pages exist with interactive question experience", () => {
  assert.equal(fileExists("src/app/(web)/nclex-rn/page.tsx"), true);
  assert.equal(fileExists("src/app/(web)/nclex-rn/page-client.tsx"), true);
  assert.equal(fileExists("src/app/(web)/nclex-pn/page.tsx"), true);
  assert.equal(fileExists("src/app/(web)/nclex-pn/page-client.tsx"), true);

  // Check RN interactive scenario
  const rnCode = read("src/app/(web)/nclex-rn/page-client.tsx");
  assert.match(rnCode, /SAMPLE_RN_QUESTION/);
  assert.match(rnCode, /Physiological Adaptation/);
  assert.match(rnCode, /Elevate the head of the bed to high-Fowler's position/);
  assert.match(rnCode, /ProductVideoPlayer/);

  // Check PN interactive scenario
  const pnCode = read("src/app/(web)/nclex-pn/page-client.tsx");
  assert.match(pnCode, /PN_SAMPLE_QUESTION/);
  assert.match(pnCode, /Stimulate the client, elevate the head of the bed/);
  assert.match(pnCode, /ProductVideoPlayer/);
});

test("Parity Check 5: Canonical and alternate exam routes remain preserved", () => {
  assert.equal(fileExists("src/app/(web)/pages/exams/nclex-rn/page.tsx"), true);
  assert.equal(fileExists("src/app/(web)/pages/exams/nclex-pn/page.tsx"), true);

  const examRn = read("src/app/(web)/pages/exams/nclex-rn/page.tsx");
  assert.match(examRn, /NCLEXRNPageClient/);

  const examPn = read("src/app/(web)/pages/exams/nclex-pn/page.tsx");
  assert.match(examPn, /NCLEXPNPageClient/);
});

test("Parity Check 6: Study guide 7 domains taxonomy complete", () => {
  assert.equal(STUDY_GUIDE_CATEGORIES.length, 7);
  const slugs = STUDY_GUIDE_CATEGORIES.map((c) => c.slug);
  assert.deepEqual(slugs, [
    "medical-surgical",
    "pharmacology",
    "maternal-newborn",
    "pediatrics",
    "mental-health",
    "fundamentals",
    "leadership-delegation",
  ]);
});

test("Parity Check 7: NCLEX boundary preservation remains active and enforced", () => {
  assert.deepEqual(ACTIVE_NCLEX_SEGMENTS, ["NCLEX_RN", "NCLEX_PN"]);
  assert.deepEqual(ACTIVE_NCLEX_DASHBOARDS, ["nclex-rn", "nclex-pn"]);

  // Non-NCLEX tracks must still be excluded
  assert.equal(isExcludedNonNclexPath("/pages/exams/ati-teas"), true);
  assert.equal(isExcludedNonNclexPath("/pages/exams/hesi-a2"), true);
  assert.equal(isExcludedNonNclexPath("/pages/exams/lpn-nursing"), true);
  assert.equal(isExcludedNonNclexPath("/ati-teas"), true);

  // Active NCLEX routes must NOT be excluded
  assert.equal(isExcludedNonNclexPath("/nclex-rn"), false);
  assert.equal(isExcludedNonNclexPath("/nclex-pn"), false);
  assert.equal(isExcludedNonNclexPath("/pages/exams/nclex-rn"), false);
  assert.equal(isExcludedNonNclexPath("/pages/exams/nclex-pn"), false);
});
