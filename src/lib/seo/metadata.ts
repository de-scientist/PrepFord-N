import type { Metadata } from "next";
import { BRAND } from "@/lib/brand";
import { SITE_URL } from "@/lib/config/siteLinks";

export interface PublicPageMetadataOptions {
  /** Short page title without the brand suffix (the (web)/layout template appends `PrepFord NCLEX | %s`). */
  title: string;
  /** Optional explicit full title when bypassing the parent template. */
  absoluteTitle?: string;
  /** Concise, page-specific meta description. */
  description: string;
  /** Canonical path starting with `/` (e.g. `/nclex-rn`, `/study-guide/pharmacology`). */
  canonicalPath: string;
  /** Optional Open Graph / Twitter image path or absolute URL. */
  imagePath?: string;
  /** Image alt text. */
  imageAlt?: string;
  /** Open Graph type (defaults to `website`). */
  ogType?: "website" | "article";
  /** Optional robots override (defaults to index: true, follow: true). */
  robots?: Metadata["robots"];
}

const DEFAULT_OG_IMAGE = "/images/illustrations/prepford-landing-hero.png";

/**
 * Strips accidental trailing brand suffixes so `(web)/layout.tsx`'s template
 * (`PrepFord NCLEX | %s`) never produces duplicate brand names.
 */
export function stripBrandSuffix(rawTitle: string): string {
  return rawTitle
    .replace(/\s*\|\s*PrepFord(?:\s+NCLEX(?:\s+(?:Prep|Study\s+Guide))?)?\s*$/i, "")
    .trim();
}

/**
 * Builds consistent, canonicalized Next.js Metadata for public PrepFord NCLEX pages.
 */
export function buildPublicMetadata(options: PublicPageMetadataOptions): Metadata {
  const cleanTitle = stripBrandSuffix(options.title);
  const fullTitle = options.absoluteTitle ?? `${BRAND.fullName} | ${cleanTitle}`;
  const canonicalPath = options.canonicalPath.startsWith("/")
    ? options.canonicalPath
    : `/${options.canonicalPath}`;
  const imageUrl = options.imagePath ?? DEFAULT_OG_IMAGE;
  const imageAlt = options.imageAlt ?? fullTitle;

  return {
    title: options.absoluteTitle ? { absolute: options.absoluteTitle } : cleanTitle,
    description: options.description,
    alternates: {
      canonical: canonicalPath,
    },
    robots: options.robots ?? { index: true, follow: true },
    openGraph: {
      siteName: BRAND.fullName,
      type: options.ogType ?? "website",
      url: canonicalPath,
      title: fullTitle,
      description: options.description,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: options.description,
      images: [imageUrl],
    },
  };
}

/**
 * Builds `noindex, nofollow` metadata for internal, utility, or duplicate alias routes.
 */
export function buildNoIndexMetadata(options: {
  title: string;
  description: string;
  canonicalPath?: string;
  follow?: boolean;
}): Metadata {
  const cleanTitle = stripBrandSuffix(options.title);
  return {
    title: cleanTitle,
    description: options.description,
    ...(options.canonicalPath ? { alternates: { canonical: options.canonicalPath } } : {}),
    robots: {
      index: false,
      follow: options.follow ?? false,
    },
  };
}

/**
 * Resolves a relative path to an absolute canonical URL using `SITE_URL`.
 */
export function toAbsoluteCanonicalUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return normalized === "/" ? SITE_URL : `${SITE_URL}${normalized}`;
}
