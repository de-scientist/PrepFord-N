import type { Metadata } from "next";
import { BRAND } from "@/lib/brand";
import { SITE_URL } from "@/lib/config/siteLinks";
import { NCLEXRNPageClient } from "./page-client";

const RN_META_TITLE = "PrepFord NCLEX | NCLEX-RN Exam Preparation";
const RN_META_DESCRIPTION =
  "Prepare for the NCLEX-RN with PrepFord NCLEX. Practice Next Generation NCLEX clinical judgment questions, CAT, RAT, StandAlone exams, and structured study guides.";

export const metadata: Metadata = {
  title: {
    absolute: RN_META_TITLE,
  },
  description: RN_META_DESCRIPTION,
  alternates: {
    canonical: "/nclex-rn",
  },
  openGraph: {
    title: RN_META_TITLE,
    description: RN_META_DESCRIPTION,
    url: "/nclex-rn",
    siteName: BRAND.fullName,
    type: "website",
    images: [
      {
        url: "/images/illustrations/prepford-rn-pathway-card.png",
        width: 1200,
        height: 630,
        alt: "PrepFord NCLEX — NCLEX-RN Exam Preparation",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: RN_META_TITLE,
    description: RN_META_DESCRIPTION,
    images: ["/images/illustrations/prepford-rn-pathway-card.png"],
  },
};

export default function RNPage() {
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Course",
      name: "PrepFord NCLEX — NCLEX-RN Exam Preparation",
      description: RN_META_DESCRIPTION,
      provider: {
        "@type": "Organization",
        name: BRAND.fullName,
        url: SITE_URL,
      },
      educationalCredentialAwarded: "Registered Nurse (NCLEX-RN) Licensure Preparation",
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
        { "@type": "ListItem", position: 2, name: "NCLEX-RN", item: `${SITE_URL}/nclex-rn` },
      ],
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <NCLEXRNPageClient />
    </>
  );
}
