import type { Metadata } from "next";
import { RatWorkspace } from "@/components/assessments/RatWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-RN RAT Readiness Assessment",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <RatWorkspace pathwaySlug="nclex-rn" />;
}
