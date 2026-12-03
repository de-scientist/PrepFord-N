import type { Metadata } from "next";
import { VideosWorkspace } from "@/components/study/VideosWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-RN Video Library",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <VideosWorkspace pathwaySlug="nclex-rn" />;
}
