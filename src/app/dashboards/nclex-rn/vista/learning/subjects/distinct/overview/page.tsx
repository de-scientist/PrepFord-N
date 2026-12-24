import type { Metadata } from "next";
import { Suspense } from "react";
import { SubjectsOverviewWorkspace } from "@/components/study/SubjectsOverviewWorkspace";
import { LoadingCardSkeleton } from "@/components/ui/state-views";
import { NCLEX_RN_CONFIG } from "@/lib/config/nclexProgramIdentity";

export const metadata: Metadata = {
  title: "NCLEX-RN Subjects",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <LoadingCardSkeleton rows={4} />
        </div>
      }
    >
      <SubjectsOverviewWorkspace
        pathwaySlug="nclex-rn"
        defaultParentIdentifier={NCLEX_RN_CONFIG.primaryCourseGuidId}
      />
    </Suspense>
  );
}
