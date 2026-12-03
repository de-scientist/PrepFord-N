import type { Metadata } from "next";
import { BRAND } from "@/lib/brand";
import { SITE_URL } from "@/lib/config/siteLinks";
import { NCLEXPNPageClient } from "./page-client";

const PN_META_TITLE = "PrepFord NCLEX | NCLEX-PN Exam Preparation";
const PN_META_DESCRIPTION =
  "Prepare for the NCLEX-PN with PrepFord NCLEX. Practice LPN/LVN clinical scenarios, CAT, RAT, StandAlone assessments, and structured nursing study guides.";

export const metadata: Metadata = {
  title: {
    absolute: PN_META_TITLE,
  },
  description: PN_META_DESCRIPTION,
  alternates: {
    canonical: "/nclex-pn",
  },
  openGraph: {
    title: PN_META_TITLE,
    description: PN_META_DESCRIPTION,
    url: "/nclex-pn",
    siteName: BRAND.fullName,
    type: "website",
    images: [
      {
        url: "/images/illustrations/prepford-pn-pathway-card.png",
        width: 1200,
        height: 630,
        alt: "PrepFord NCLEX — NCLEX-PN Exam Preparation",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: PN_META_TITLE,
    description: PN_META_DESCRIPTION,
    images: ["/images/illustrations/prepford-pn-pathway-card.png"],
  },
};

export default function PNPage() {
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Course",
      name: "PrepFord NCLEX — NCLEX-PN Exam Preparation",
      description: PN_META_DESCRIPTION,
      provider: {
        "@type": "Organization",
        name: BRAND.fullName,
        url: SITE_URL,
      },
      educationalCredentialAwarded: "Practical / Vocational Nurse (NCLEX-PN) Licensure Preparation",
      hasCourseInstance: {
        "@type": "CourseInstance",
        courseMode: "online",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "NCLEX-PN", item: `${SITE_URL}/nclex-pn` },
      ],
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <NCLEXPNPageClient />
    </>
  );
}
