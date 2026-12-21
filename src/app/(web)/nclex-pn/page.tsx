import type { Metadata } from "next";
import { BRAND } from "@/lib/brand";
import {
  buildBreadcrumbListSchema,
  buildCourseSchema,
  buildWebPageSchema,
  serializeJsonLd,
} from "@/lib/seo/structuredData";
import { NCLEXPNPageClient } from "./page-client";

const PN_META_TITLE = "NCLEX-PN Exam Preparation | Practical Nursing Practice | PrepFord";
const PN_META_DESCRIPTION =
  "Prepare for Practical and Vocational Nurse (LPN/LVN) licensure with PrepFord NCLEX-PN. Practice focused data collection, medication safety, practical nursing clinical scenarios, and PN study resources.";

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
    buildWebPageSchema({
      name: PN_META_TITLE,
      description: PN_META_DESCRIPTION,
      path: "/nclex-pn",
    }),
    buildCourseSchema({
      name: "PrepFord NCLEX — NCLEX-PN Exam Preparation",
      description: PN_META_DESCRIPTION,
      path: "/nclex-pn",
      credentialAwarded: "Practical / Vocational Nurse (NCLEX-PN) Licensure Preparation",
    }),
    buildBreadcrumbListSchema([
      { name: "Home", path: "/" },
      { name: "NCLEX-PN", path: "/nclex-pn" },
    ]),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <NCLEXPNPageClient />
    </>
  );
}
