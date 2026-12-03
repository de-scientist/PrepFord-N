import type { Metadata } from "next";
import { PerformanceIntelligenceWorkspace } from "@/components/dashboards/learner/PerformanceIntelligenceWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-RN Performance Analytics",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <PerformanceIntelligenceWorkspace pathwaySlug="nclex-rn" />;
}
