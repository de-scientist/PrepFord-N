import type { Metadata } from "next";
import HomePageContent from "@/app/(web)/pages/home/home";

export const metadata: Metadata = {
  title: "PrepFord | NCLEX-RN & NCLEX-PN Exam Preparation",
  description:
    "Prepare for the NCLEX-RN and NCLEX-PN with PrepFord's available nursing practice questions, study notes, and learning resources.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "PrepFord | NCLEX-RN & NCLEX-PN Exam Preparation",
    description:
      "Prepare for the NCLEX-RN and NCLEX-PN with PrepFord's available nursing practice questions, study notes, and learning resources.",
    url: "/",
    type: "website",
  },
};

export default function HomePage() {
  return <HomePageContent />;
}
