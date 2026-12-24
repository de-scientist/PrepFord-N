import type { Metadata } from "next";
import { StudyScheduleWorkspace } from "@/components/study/StudyScheduleWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-RN Study Schedule",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <StudyScheduleWorkspace pathwaySlug="nclex-rn" />;
}
