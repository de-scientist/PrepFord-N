import type { Metadata } from 'next';
import { APP_NAME } from '@/lib/config/config';
import { SITE_URL, SITE_LINKS } from '@/lib/config/siteLinks';
import { WebChromeShell } from './WebChromeShell';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${APP_NAME} – NCLEX-RN & NCLEX-PN Exam Prep`,
    template: `%s | ${APP_NAME}`,
  },
  description: `${APP_NAME} is a focused learning platform for NCLEX-RN and NCLEX-PN candidates, built with clinical accuracy and transparent assessment at its core.`,
  applicationName: APP_NAME,
  robots: { index: true, follow: true },
  openGraph: { siteName: APP_NAME, type: "website", url: SITE_URL, title: APP_NAME },
};

const siteJsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: APP_NAME,
    alternateName: APP_NAME.replace(/\s/g, ""),
    url: SITE_URL,
  },
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: APP_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }} />
      <WebChromeShell>{children}</WebChromeShell>
    </>
  );
}
