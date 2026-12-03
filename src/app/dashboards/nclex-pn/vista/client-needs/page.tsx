import type { Metadata } from "next";
import { ClientNeedsWorkspace } from "@/components/dashboards/learner/ClientNeedsWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-PN Client Needs Mastery",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ClientNeedsWorkspace pathwaySlug="nclex-pn" />;
}
