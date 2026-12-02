"use client";

import { Suspense } from "react";
import { StandAloneWorkspace } from "@/components/assessments/StandAloneWorkspace";

export default function NclexPnStandAlonePage() {
  return (
    <Suspense fallback={null}>
      <StandAloneWorkspace pathwaySlug="nclex-pn" />
    </Suspense>
  );
}
