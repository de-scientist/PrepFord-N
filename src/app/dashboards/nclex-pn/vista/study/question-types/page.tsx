import type { Metadata } from "next";
import { QuestionTypesWorkspace } from "@/components/study/QuestionTypesWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-PN Study by Question Type",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <QuestionTypesWorkspace pathwaySlug="nclex-pn" />;
}
