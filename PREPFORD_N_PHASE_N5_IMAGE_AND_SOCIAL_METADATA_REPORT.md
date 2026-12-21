# PREPFORD-N — PHASE N.5 IMAGE AND SOCIAL METADATA REPORT

**Date:** 2026-12-21  
**Status:** Implemented & Automated-Tested

---

## 1. Brand & Open Graph Assets

- **Default OG Image:** `/images/illustrations/prepford-landing-hero.png` (`1200x630`), resolved against canonical `metadataBase` (`https://www.prepford.com`).
- **Pathway OG Images:**
  - `/nclex-rn`: `/images/illustrations/prepford-rn-pathway-card.png` (`1200x630`)
  - `/nclex-pn`: `/images/illustrations/prepford-pn-pathway-card.png` (`1200x630`)
  - `/study-guide` & articles: `/images/illustrations/prepford-study-guide-overview.png` (`1200x630`)
- **Logo Metadata:** `Organization` and `Article` publisher schemas use `https://www.prepford.com/prepford-logo.png` with verified `1024x1024` dimensions (`BRAND.logo`).
- **Twitter/X Cards:** `summary_large_image` configured on root `(web)/layout.tsx`, homepage, `/nclex-rn`, `/nclex-pn`, `/study-guide`, and all `buildPublicMetadata` routes.

## 2. Verification Status

- **Implemented & Automated-tested:** `SEO-01`, `N5-SEO-03` pass.
