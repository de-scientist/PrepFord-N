import type { Metadata } from "next";
import { SupportFeedbackWorkspace } from "@/components/account/SupportFeedbackWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-PN Support & Feedback",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <SupportFeedbackWorkspace pathwaySlug="nclex-pn" />;
}
