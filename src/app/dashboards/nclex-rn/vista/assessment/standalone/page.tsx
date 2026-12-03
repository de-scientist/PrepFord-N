import type { Metadata } from "next";
import { Suspense } from "react";
import { StandAloneWorkspace } from "@/components/assessments/StandAloneWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-RN StandAlone Practice Exam",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <StandAloneWorkspace pathwaySlug="nclex-rn" />
    </Suspense>
  );
}
