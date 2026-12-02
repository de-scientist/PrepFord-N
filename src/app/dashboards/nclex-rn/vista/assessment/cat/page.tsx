"use client";

import { Suspense } from "react";
import { CatWorkspace } from "@/components/assessments/CatWorkspace";

export default function NclexRnCatPage() {
  return (
    <Suspense fallback={null}>
      <CatWorkspace pathwaySlug="nclex-rn" />
    </Suspense>
  );
}
