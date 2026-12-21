import type { Metadata } from "next";
import { BRAND } from "@/lib/brand";
import {
  buildBreadcrumbListSchema,
  buildCourseSchema,
  buildWebPageSchema,
  serializeJsonLd,
} from "@/lib/seo/structuredData";
import { NCLEXRNPageClient } from "./page-client";

const RN_META_TITLE = "NCLEX-RN Exam Preparation | Practice Questions & Study Resources | PrepFord";
const RN_META_DESCRIPTION =
  "Prepare for Registered Nurse licensure with PrepFord NCLEX-RN. Practice clinical judgment questions, detailed rationales, CAT, RAT readiness assessments, and 7-domain study resources.";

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
    buildWebPageSchema({
      name: RN_META_TITLE,
      description: RN_META_DESCRIPTION,
      path: "/nclex-rn",
    }),
    buildCourseSchema({
      name: "PrepFord NCLEX — NCLEX-RN Exam Preparation",
      description: RN_META_DESCRIPTION,
      path: "/nclex-rn",
      credentialAwarded: "Registered Nurse (NCLEX-RN) Licensure Preparation",
    }),
    buildBreadcrumbListSchema([
      { name: "Home", path: "/" },
      { name: "NCLEX-RN", path: "/nclex-rn" },
    ]),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <NCLEXRNPageClient />
    </>
  );
}
