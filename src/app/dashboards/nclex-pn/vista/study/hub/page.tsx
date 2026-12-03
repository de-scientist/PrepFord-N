import type { Metadata } from "next";
import { StudyLibraryWorkspace } from "@/components/study/StudyLibraryWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-PN Study Library",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <StudyLibraryWorkspace pathwaySlug="nclex-pn" />;
}
