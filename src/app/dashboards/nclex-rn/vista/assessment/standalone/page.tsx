"use client";

import { Suspense } from "react";
import { StandAloneWorkspace } from "@/components/assessments/StandAloneWorkspace";

export default function NclexRnStandAlonePage() {
  return (
    <Suspense fallback={null}>
      <StandAloneWorkspace pathwaySlug="nclex-rn" />
    </Suspense>
  );
}
