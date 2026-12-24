import type { Metadata } from "next";
import { CaseStudiesWorkspace } from "@/components/study/CaseStudiesWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-PN Clinical Case Studies",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <CaseStudiesWorkspace pathwaySlug="nclex-pn" />;
}
