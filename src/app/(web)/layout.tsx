import type { Metadata } from 'next';
import { APP_NAME } from '@/lib/config/config';
import { BRAND } from '@/lib/brand';
import { SITE_URL, SITE_LINKS } from '@/lib/config/siteLinks';
import { serializeJsonLd } from '@/lib/seo/structuredData';
import { WebChromeShell } from './WebChromeShell';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${APP_NAME} | NCLEX-RN & NCLEX-PN Exam Preparation`,
    template: `${APP_NAME} | %s`,
  },
  description: `${APP_NAME} is an independent nursing licensure preparation platform for NCLEX-RN and NCLEX-PN candidates, built with clinical accuracy and transparent assessment at its core.`,
  applicationName: APP_NAME,
  robots: { index: true, follow: true },
  openGraph: {
    siteName: APP_NAME,
    locale: "en_US",
    type: "website",
    url: SITE_URL,
    title: `${APP_NAME} | NCLEX-RN & NCLEX-PN Exam Preparation`,
    description: `${APP_NAME} provides dedicated NCLEX-RN and NCLEX-PN practice questions, CAT/RAT/StandAlone assessments, and clinical study resources.`,
    images: [
      {
        url: `${SITE_URL}/images/illustrations/prepford-landing-hero.png`,
        width: 1200,
        height: 630,
        alt: `${APP_NAME} — NCLEX-RN and NCLEX-PN Exam Preparation`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${APP_NAME} | NCLEX-RN & NCLEX-PN Exam Preparation`,
    description: `${APP_NAME} provides dedicated NCLEX-RN and NCLEX-PN practice questions, clinical rationales, and study resources.`,
    images: [`${SITE_URL}/images/illustrations/prepford-landing-hero.png`],
  },
};

const siteJsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: APP_NAME,
    alternateName: "PrepFord",
    url: SITE_URL,
  },
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: APP_NAME,
    alternateName: "PrepFord",
    url: SITE_URL,
    email: BRAND.supportEmail,
    logo: {
      "@type": "ImageObject",
      url: `${SITE_URL}/prepford-logo.png`,
      width: BRAND.logo.width,
      height: BRAND.logo.height,
    },
    description:
      "Independent examination preparation platform dedicated to NCLEX-RN and NCLEX-PN nursing licensure candidates.",
  },
  {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: SITE_LINKS.map((l, i) => ({
      "@type": "SiteNavigationElement",
      position: i + 1,
      name: l.name,
      url: `${SITE_URL}${l.href}`,
    })),
  },
];

export default function WebLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(siteJsonLd) }} />
      <WebChromeShell>{children}</WebChromeShell>
    </>
  );
}
