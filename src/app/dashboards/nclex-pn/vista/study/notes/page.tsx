import type { Metadata } from "next";
import { NotesWorkspace } from "@/components/study/NotesWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-PN Study Notes",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <NotesWorkspace pathwaySlug="nclex-pn" />;
}
