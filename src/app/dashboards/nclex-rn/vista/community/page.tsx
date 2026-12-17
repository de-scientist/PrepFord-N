import type { Metadata } from "next";
import { CommunityWorkspace } from "@/components/community/CommunityWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-RN Community",
  robots: { index: false, follow: false },
};

export default function NclexRnCommunityPage() {
  return <CommunityWorkspace pathwaySlug="nclex-rn" />;
}
