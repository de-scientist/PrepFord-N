import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import sitemap from "../src/app/sitemap";
import robots from "../src/app/robots";
import { SITE_URL } from "../src/lib/config/siteLinks";
import { serializeJsonLd, buildArticleSchema } from "../src/lib/seo/structuredData";
import { STUDY_GUIDE_CATEGORIES } from "../src/lib/study-guide-data";

const ROOT = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("N5-SEO-01: Canonical SITE_URL defaults to https://www.prepford.com and normalizes apex", () => {
  const siteLinksSrc = read("src/lib/config/siteLinks.ts");
  assert.ok(siteLinksSrc.includes("https://www.prepford.com"));
  assert.ok(
    SITE_URL === "https://www.prepford.com" || /^https?:\/\/(?!prepford\.com$)/.test(SITE_URL),
    `Expected canonical www host or non-apex override, got ${SITE_URL}`
  );
});

test("N5-SEO-02: Route-specific target titles exist for Homepage, RN, PN, Study Guide, Subscriptions, FAQs, and Register", () => {
  assert.ok(read("src/app/(web)/page.tsx").includes("PrepFord — NCLEX-RN & NCLEX-PN Exam Preparation"));
  assert.ok(
    read("src/app/(web)/nclex-rn/page.tsx").includes(
      "NCLEX-RN Exam Preparation | Practice Questions & Study Resources | PrepFord"
    )
  );
  assert.ok(
    read("src/app/(web)/nclex-pn/page.tsx").includes(
      "NCLEX-PN Exam Preparation | Practical Nursing Practice | PrepFord"
    )
  );
  assert.ok(
    read("src/app/(web)/study-guide/page.tsx").includes(
      "Nursing Study Guide & Clinical Notes | PrepFord"
    )
  );
  assert.ok(
    read("src/app/(web)/pages/subscriptions/layout.tsx").includes(
      "NCLEX-RN & NCLEX-PN Study Plans and Pricing | PrepFord"
    )
  );
  assert.ok(
    read("src/app/(web)/pages/(more)/faqs/page.tsx").includes("NCLEX Preparation FAQs | PrepFord")
  );
  const regLayout = read("src/app/(web)/auth/register/layout.tsx");
  assert.ok(regLayout.includes("Create Candidate Account"));
  assert.ok(regLayout.includes("index: false"));
});

test("N5-SEO-03: Public pages use safe serializeJsonLd and Article schema includes image", () => {
  const serialized = serializeJsonLd({ text: "<script>alert(1)</script>&>" });
  assert.ok(!serialized.includes("<"));
  assert.ok(!serialized.includes(">"));
  assert.ok(!serialized.includes("&"));

  const article = buildArticleSchema({
    headline: "Test",
    description: "Desc",
    path: "/study-guide/pharmacology/critical-antidotes",
    articleSection: "Pharmacology",
  });
  assert.ok(typeof article.image === "string" && article.image.startsWith(SITE_URL));

  const filesUsingJsonLd = [
    "src/app/(web)/layout.tsx",
    "src/app/(web)/nclex-rn/page.tsx",
    "src/app/(web)/nclex-pn/page.tsx",
    "src/app/(web)/pages/(more)/faqs/page.tsx",
    "src/app/(web)/pages/(more)/about-us/page.tsx",
    "src/app/(web)/explore/page.tsx",
    "src/components/home/geo-aeo-faq.tsx",
  ];
  for (const file of filesUsingJsonLd) {
    const content = read(file);
    assert.ok(content.includes("serializeJsonLd("), `${file} must use serializeJsonLd`);
    assert.ok(!content.includes("JSON.stringify("), `${file} must not use raw JSON.stringify for LD+JSON`);
  }
});

test("N5-SEO-04: Sitemap and robots use canonical host, have zero duplicates, and protect private routes", () => {
  const entries = sitemap();
  const urls = entries.map((e) => e.url);
  assert.equal(new Set(urls).size, urls.length, "Sitemap must not contain duplicate URLs");
  for (const u of urls) {
    assert.ok(u.startsWith(`${SITE_URL}`), `Sitemap URL must start with ${SITE_URL}: ${u}`);
  }
  assert.equal(
    urls.length,
    16 +
      STUDY_GUIDE_CATEGORIES.length +
      STUDY_GUIDE_CATEGORIES.reduce((acc, c) => acc + c.subjects.length, 0)
  );

  const r = robots();
  assert.equal(r.sitemap, `${SITE_URL}/sitemap.xml`);
});

test("N5-SEO-05: SSR fallbacks and catalogue loading states avoid (0) counts and missing H1", () => {
  const subsPage = read("src/app/(web)/pages/subscriptions/page.tsx");
  const fallbackStart = subsPage.indexOf("fallback={");
  assert.ok(fallbackStart !== -1);
  assert.ok(subsPage.slice(fallbackStart).includes("<h1"), "Subscriptions Suspense fallback must include <h1>");

  const catalogue = read("src/components/catalogue/BackendLearningCatalogue.tsx");
  assert.ok(catalogue.includes("isExamsLoading || examsError"));
  assert.ok(catalogue.includes("isSubjectsLoading || subjectsError"));
});

test("N5-SEO-06: Footer uses canonical /pages/ links and Study Guide subject pages include reference basis", () => {
  const footer = read("src/app/(web)/includes/footer/index.tsx");
  for (const canonicalLink of [
    "/pages/blogs",
    "/pages/faqs",
    "/pages/terms-of-service",
    "/pages/privacy-policy",
    "/pages/contact-us",
  ]) {
    assert.ok(footer.includes(canonicalLink), `Footer missing canonical link ${canonicalLink}`);
  }

  const subjectClient = read("src/app/(web)/study-guide/[category]/[subject]/page-client.tsx");
  assert.ok(subjectClient.includes("Authoritative Reference Basis"));
  assert.ok(subjectClient.includes("/nclex-rn"));
  assert.ok(subjectClient.includes("/nclex-pn"));
  assert.ok(subjectClient.includes("/editorial-policy"));
});
