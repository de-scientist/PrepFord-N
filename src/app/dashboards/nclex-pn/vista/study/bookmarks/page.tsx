import type { Metadata } from "next";
import { BookmarksWorkspace } from "@/components/study/BookmarksWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-PN Bookmarks",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <BookmarksWorkspace pathwaySlug="nclex-pn" />;
}
