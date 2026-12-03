/**
 * PrepFord Brand Configuration
 * Centralized source of truth for application branding, assets, and metadata.
 */

export const BRAND = {
  name: "PrepFord NCLEX",
  fullName: "PrepFord NCLEX",
  wordmarkLines: ["PrepFord", "NCLEX"] as const,
  tagline: "Prepare with clarity",
  description:
    "PrepFord NCLEX is a focused examination preparation platform for NCLEX-RN and NCLEX-PN candidates, built with clinical accuracy and transparent assessment at its core.",
  logo: {
    assetPath: "/prepford-logo.png",
    alt: "PrepFord NCLEX logo",
    width: 1024,
    height: 1024,
  },
  favicon: {
    assetPath: "/prepford-logo.png",
    type: "image/png",
  },
  supportEmail: "support@prepford.com",
  educatorsEmail: "educators@prepford.com",
  legalEmail: "legal@prepford.com",
  socials: {
    linkedin: "https://www.linkedin.com/company/prepford",
    twitter: "https://x.com/prepford",
    youtube: "https://www.youtube.com/@prepford",
    facebook: "https://www.facebook.com/prepford",
  },
} as const;

export type BrandConfig = typeof BRAND;
