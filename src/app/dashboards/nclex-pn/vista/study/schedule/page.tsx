import type { Metadata } from "next";
import { StudyScheduleWorkspace } from "@/components/study/StudyScheduleWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-PN Study Schedule",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <StudyScheduleWorkspace pathwaySlug="nclex-pn" />;
}
