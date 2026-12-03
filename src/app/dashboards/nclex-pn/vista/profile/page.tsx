import type { Metadata } from "next";
import { ProfileSecurityWorkspace } from "@/components/account/ProfileSecurityWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-PN Profile & Security",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ProfileSecurityWorkspace pathwaySlug="nclex-pn" />;
}
