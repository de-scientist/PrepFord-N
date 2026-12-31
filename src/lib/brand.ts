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
    width: 1200,
    height: 1200,
  },
  favicon: {
    assetPath: "/prepford-logo.png",
    type: "image/png",
  },
  colors: {
    primaryDarkTeal: "#245558",
    secondaryTeal: "#478684",
    deepTeal: "#12353B",
    goldAccent: "#C79C5E",
    lightGold: "#F4DCAE",
    warmBackground: "#FBF9F4",
    darkBackground: "#0B1220",
    darkSurface: "#142033",
  },
  typography: {
    sans: "var(--font-sans, Outfit, Arial, Helvetica, sans-serif)",
    mono: "var(--font-mono, monospace)",
  },
  radii: {
    sm: "0.5rem",
    md: "0.75rem",
    lg: "1rem",
    xl: "1.5rem",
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
