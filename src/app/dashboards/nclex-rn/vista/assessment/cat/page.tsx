import type { Metadata } from "next";
import { Suspense } from "react";
import { CatWorkspace } from "@/components/assessments/CatWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-RN CAT Assessment",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <CatWorkspace pathwaySlug="nclex-rn" />
    </Suspense>
  );
}
