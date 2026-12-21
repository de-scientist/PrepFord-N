import type { Metadata } from "next";
import HomePageContent from "@/app/(web)/pages/home/home";

const HOME_TITLE = "PrepFord — NCLEX-RN & NCLEX-PN Exam Preparation";
const HOME_DESCRIPTION =
  "Independent NCLEX preparation platform with separate NCLEX-RN and NCLEX-PN pathways, clinical judgment practice questions, step-by-step rationales, and 7-domain nursing study guides.";

export const metadata: Metadata = {
  title: {
    absolute: HOME_TITLE,
  },
  description: HOME_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    url: "/",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
  },
};

export default function HomePage() {
  return <HomePageContent />;
}
