import type { Metadata } from "next";
import { FlashcardsWorkspace } from "@/components/study/FlashcardsWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-RN Flashcards & Spaced Repetition",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <FlashcardsWorkspace pathwaySlug="nclex-rn" />;
}
