import type { Metadata } from "next";
import { QuestionOfTheDayWorkspace } from "@/components/study/QuestionOfTheDayWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-RN Question of the Day",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <QuestionOfTheDayWorkspace pathwaySlug="nclex-rn" />;
}
