import type { Metadata } from "next";
import { SubscriptionsWorkspace } from "@/components/account/SubscriptionsWorkspace";

export const metadata: Metadata = {
  title: "NCLEX-PN Subscription Plans",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <SubscriptionsWorkspace pathwaySlug="nclex-pn" />;
}
