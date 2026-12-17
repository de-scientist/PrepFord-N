import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import sitemap from "../src/app/sitemap";
import robots from "../src/app/robots";
import { GET as getLlmsTxt } from "../src/app/llms.txt/route";
import { STUDY_GUIDE_CATEGORIES } from "../src/lib/study-guide-data";
import { SITE_URL } from "../src/lib/config/siteLinks";
import { buildNoIndexMetadata, buildPublicMetadata, stripBrandSuffix } from "../src/lib/seo/metadata";
import {
  buildArticleSchema,
  buildBreadcrumbListSchema,
  buildCourseSchema,
  buildFaqPageSchema,
  buildLearningResourceSchema,
  serializeJsonLd,
} from "../src/lib/seo/structuredData";
import { isSimulatedModeAllowed } from "../src/lib/frontend-data/service";

const ROOT = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const exists = (rel: string) => fs.existsSync(path.join(ROOT, rel));

test("SEO-01: Metadata helper prevents duplicate brand suffixes and sets canonical/OG/Twitter", () => {
  assert.equal(stripBrandSuffix("Features | PrepFord NCLEX"), "Features");
  assert.equal(stripBrandSuffix("Cardiology | PrepFord NCLEX Study Guide"), "Cardiology");
  assert.equal(stripBrandSuffix("Med-Surg | PrepFord NCLEX Prep"), "Med-Surg");

  const meta = buildPublicMetadata({
    title: "Platform Features | PrepFord NCLEX",
    description: "Explore PrepFord NCLEX platform features.",
    canonicalPath: "/features",
  });

  assert.equal(meta.title, "Platform Features");
  assert.equal(meta.alternates?.canonical, "/features");
  assert.equal(meta.openGraph?.title, "PrepFord NCLEX | Platform Features");
  assert.equal(meta.twitter?.title, "PrepFord NCLEX | Platform Features");

  const noindex = buildNoIndexMetadata({
    title: "Search Resources",
    description: "Internal search.",
  });
  assert.deepEqual(noindex.robots, { index: false, follow: false });
});

test("SEO-02: Dynamic sitemap includes all public hubs and Study Guide routes without private/excluded paths", () => {
  const entries = sitemap();
  const urls = entries.map((e) => e.url);

  const expectedStaticPaths = [
    "",
    "/nclex-rn",
    "/nclex-pn",
    "/study-guide",
    "/features",
    "/educators",
    "/editorial-policy",
    "/pages/subscriptions",
    "/pages/faqs",
    "/pages/about-us",
    "/pages/blogs",
    "/pages/reviews",
    "/explore",
    "/pages/contact-us",
    "/pages/privacy-policy",
    "/pages/terms-of-service",
  ];

  for (const p of expectedStaticPaths) {
    assert.ok(urls.includes(`${SITE_URL}${p}`), `Sitemap missing ${SITE_URL}${p}`);
  }

  for (const cat of STUDY_GUIDE_CATEGORIES) {
    assert.ok(
      urls.includes(`${SITE_URL}/study-guide/${cat.slug}`),
      `Sitemap missing category /study-guide/${cat.slug}`
    );
    for (const subj of cat.subjects) {
      assert.ok(
        urls.includes(`${SITE_URL}/study-guide/${cat.slug}/${subj.slug}`),
        `Sitemap missing subject /study-guide/${cat.slug}/${subj.slug}`
      );
    }
  }

  const forbiddenPrefixes = [
    "/dashboards",
    "/auth",
    "/api",
    "/web",
    "/admin",
    "/pages/exams",
    "/pages/entrance",
    "/pages/seek",
    "/pages/create",
    "/pages/actions",
    "/ati-teas",
    "/hesi-a2",
  ];

  for (const url of urls) {
    for (const bad of forbiddenPrefixes) {
      assert.ok(!url.includes(bad), `Sitemap must not include ${bad}: got ${url}`);
    }
  }
});

test("SEO-03: robots.txt allows public hubs & llms.txt and disallows private/internal routes", () => {
  const config = robots();
  assert.equal(config.sitemap, `${SITE_URL}/sitemap.xml`);

  const rules = Array.isArray(config.rules) ? config.rules[0] : config.rules;
  const allow = Array.isArray(rules.allow) ? rules.allow : [rules.allow ?? ""];
  const disallow = Array.isArray(rules.disallow) ? rules.disallow : [rules.disallow ?? ""];

  for (const p of ["/", "/nclex-rn", "/nclex-pn", "/study-guide", "/features", "/educators", "/editorial-policy", "/llms.txt"]) {
    assert.ok(allow.includes(p), `robots.txt should allow ${p}`);
  }

  for (const p of ["/dashboards/", "/auth/", "/api/", "/web/", "/pages/exams/", "/pages/entrance"]) {
    assert.ok(disallow.includes(p), `robots.txt should disallow ${p}`);
  }
});

test("GEO-01: /llms.txt returns 200 text/plain with verified public URLs and no private/secret leaks", async () => {
  const res = getLlmsTxt();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "text/plain; charset=utf-8");

  const text = await res.text();
  assert.ok(text.includes("PrepFord NCLEX"));
  assert.ok(text.includes(`${SITE_URL}/nclex-rn`));
  assert.ok(text.includes(`${SITE_URL}/nclex-pn`));
  assert.ok(text.includes(`${SITE_URL}/study-guide`));
  assert.ok(text.includes(`${SITE_URL}/editorial-policy`));

  for (const cat of STUDY_GUIDE_CATEGORIES) {
    assert.ok(text.includes(`${SITE_URL}/study-guide/${cat.slug}`), `llms.txt missing ${cat.slug}`);
  }

  for (const forbidden of ["/api/castoline", "DEV_QUESTIONS", "correctOptionIds", "SKEW_LINE_APP_KEY"]) {
    assert.ok(!text.includes(forbidden), `llms.txt must not expose ${forbidden}`);
  }
});

test("SEO-04: Structured data builders serialize safely and avoid fabricated ratings", () => {
  const payload = [
    buildBreadcrumbListSchema([
      { name: "Home", path: "/" },
      { name: "Study Guide", path: "/study-guide" },
    ]),
    buildCourseSchema({
      name: "NCLEX-RN",
      description: "RN prep",
      path: "/nclex-rn",
      credentialAwarded: "RN Licensure Prep",
    }),
    buildLearningResourceSchema({
      name: "Pharmacology",
      description: "Critical antidotes",
      path: "/study-guide/pharmacology",
      learningResourceType: "Study Guide",
    }),
    buildArticleSchema({
      headline: "Critical Antidotes <script>alert(1)</script>",
      description: "Antidotes & reversal agents",
      path: "/study-guide/pharmacology/critical-antidotes",
      articleSection: "Pharmacology",
    }),
    buildFaqPageSchema([{ question: "What is CAT?", answer: "Computer Adaptive Testing." }]),
  ];

  const json = serializeJsonLd(payload);
  assert.ok(!json.includes("<script>"), "serializeJsonLd must escape <script> tags");
  assert.ok(json.includes("\\u003cscript\\u003e"));
  assert.ok(!json.includes("aggregateRating"), "Must not fabricate aggregateRating");
});

test("SEO-05: Duplicate exam alias routes canonicalize to /nclex-rn and /nclex-pn with noindex", () => {
  const rnAliasLayout = read("src/app/(web)/pages/exams/nclex-rn/layout.tsx");
  const pnAliasLayout = read("src/app/(web)/pages/exams/nclex-pn/layout.tsx");

  assert.match(rnAliasLayout, /canonical:\s*"\/nclex-rn"/);
  assert.match(rnAliasLayout, /index:\s*false/);
  assert.match(pnAliasLayout, /canonical:\s*"\/nclex-pn"/);
  assert.match(pnAliasLayout, /index:\s*false/);
});

test("SEO-06: Branded 404 page exists with noindex and public navigation links", () => {
  assert.equal(exists("src/app/not-found.tsx"), true);
  const notFound = read("src/app/not-found.tsx");
  assert.match(notFound, /index:\s*false/);
  assert.match(notFound, /href="\/nclex-rn"/);
  assert.match(notFound, /href="\/nclex-pn"/);
  assert.match(notFound, /href="\/study-guide"/);
});

test("SEC-SEO-01: Production simulated mode stays disabled and public SEO files never import devFixtures", () => {
  assert.equal(isSimulatedModeAllowed("production"), false);
  for (const rel of [
    "src/app/sitemap.ts",
    "src/app/robots.ts",
    "src/app/llms.txt/route.ts",
    "src/app/(web)/editorial-policy/page.tsx",
    "src/app/not-found.tsx",
  ]) {
    assert.ok(!read(rel).includes("devFixtures"), `${rel} must not import devFixtures`);
  }
});
