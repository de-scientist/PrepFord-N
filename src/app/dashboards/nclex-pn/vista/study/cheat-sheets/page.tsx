import type { Metadata } from "next";
import { CheatSheetsWorkspace } from "@/components/study/CheatSheetsWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-PN Clinical Cheat Sheets",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <CheatSheetsWorkspace pathwaySlug="nclex-pn" />;
}
