import type { Metadata } from "next";
import HomePageContent from "@/app/(web)/pages/home/home";

export const metadata: Metadata = {
  title: "Home — NCLEX-RN & NCLEX-PN Exam Preparation",
  description:
    "Prepare for the NCLEX-RN and NCLEX-PN with PrepFord NCLEX. Independent clinical judgment practice, CAT, RAT, StandAlone assessments, and structured study resources.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "PrepFord NCLEX | NCLEX-RN & NCLEX-PN Exam Preparation",
    description:
      "Prepare for the NCLEX-RN and NCLEX-PN with PrepFord NCLEX. Independent clinical judgment practice, CAT, RAT, StandAlone assessments, and structured study resources.",
    url: "/",
    type: "website",
  },
};

export default function HomePage() {
  return <HomePageContent />;
}
