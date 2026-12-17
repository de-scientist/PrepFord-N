import type { Metadata } from "next";
import { CommunityWorkspace } from "@/components/community/CommunityWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-PN Community",
  robots: { index: false, follow: false },
};

export default function NclexPnCommunityPage() {
  return <CommunityWorkspace pathwaySlug="nclex-pn" />;
}
