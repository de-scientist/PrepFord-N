import type { Metadata } from "next";
import { BookmarksWorkspace } from "@/components/study/BookmarksWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-RN Bookmarks",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <BookmarksWorkspace pathwaySlug="nclex-rn" />;
}
