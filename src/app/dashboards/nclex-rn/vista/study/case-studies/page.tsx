import type { Metadata } from "next";
import { CaseStudiesWorkspace } from "@/components/study/CaseStudiesWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-RN NGN Case Studies",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <CaseStudiesWorkspace pathwaySlug="nclex-rn" />;
}
