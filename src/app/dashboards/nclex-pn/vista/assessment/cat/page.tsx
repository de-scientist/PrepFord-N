"use client";

import { Suspense } from "react";
import { CatWorkspace } from "@/components/assessments/CatWorkspace";

export default function NclexPnCatPage() {
  return (
    <Suspense fallback={null}>
      <CatWorkspace pathwaySlug="nclex-pn" />
    </Suspense>
  );
}
