# PREPFORD-N — PHASE N.5 METADATA AND STRUCTURED DATA

**Date:** 2026-12-21  
**Status:** Implemented & Automated-Tested

---

## 1. Route-Specific Metadata Updates

| Route | Title Implemented | Canonical | Robots |
|---|---|---|---|
| `/` | `PrepFord — NCLEX-RN & NCLEX-PN Exam Preparation` | `/` | `index, follow` |
| `/nclex-rn` | `NCLEX-RN Exam Preparation \| Practice Questions & Study Resources \| PrepFord` | `/nclex-rn` | `index, follow` |
| `/nclex-pn` | `NCLEX-PN Exam Preparation \| Practical Nursing Practice \| PrepFord` | `/nclex-pn` | `index, follow` |
| `/study-guide` | `Nursing Study Guide & Clinical Notes \| PrepFord` | `/study-guide` | `index, follow` |
| `/pages/subscriptions` | `NCLEX-RN & NCLEX-PN Study Plans and Pricing \| PrepFord` | `/pages/subscriptions` | `index, follow` |
| `/pages/faqs` | `NCLEX Preparation FAQs \| PrepFord` | `/pages/faqs` | `index, follow` |
| `/auth/register` | `PrepFord NCLEX \| Create Candidate Account` | None | `noindex, nofollow` |

## 2. Structured Data (JSON-LD) Enhancements

- **XSS-Safe Serialization:** Replaced raw `JSON.stringify` with `serializeJsonLd` (escaping `<`, `>`, `&`) in:
  - `src/app/(web)/layout.tsx`
  - `src/app/(web)/nclex-rn/page.tsx`
  - `src/app/(web)/nclex-pn/page.tsx`
  - `src/app/(web)/pages/(more)/faqs/page.tsx`
  - `src/app/(web)/pages/(more)/about-us/page.tsx`
  - `src/app/(web)/explore/page.tsx`
  - `src/components/home/geo-aeo-faq.tsx`
- **Organization Schema (`src/app/(web)/layout.tsx`):** Added verified `email: support@prepford.com` and `ImageObject` logo (`1024x1024`). No unverified addresses, phone numbers, or founding dates were added.
- **Pathway Pages (`nclex-rn/page.tsx`, `nclex-pn/page.tsx`):** Added `WebPage` schema alongside `Course` and `BreadcrumbList`.
- **Study Guide Articles (`src/lib/seo/structuredData.ts`):** Added `image` and `ImageObject` publisher logo dimensions to `buildArticleSchema`.

## 3. Verification Status

- **Implemented & Automated-tested:** `N5-SEO-02`, `N5-SEO-03`, `SEO-01`, `SEO-04` pass.
- **Search Console / Rich Results Test:** Not verified (requires live deployment and external Google Rich Results Test).
