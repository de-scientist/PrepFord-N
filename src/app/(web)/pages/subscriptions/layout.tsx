import type { Metadata } from "next";
import { buildPublicMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPublicMetadata({
  title: "NCLEX-RN & NCLEX-PN Study Plans and Pricing",
  absoluteTitle: "NCLEX-RN & NCLEX-PN Study Plans and Pricing | PrepFord",
  description:
    "Compare PrepFord NCLEX-RN and NCLEX-PN study plans, access durations, and assessment entitlements fetched live from the PrepFord subscription service.",
  canonicalPath: "/pages/subscriptions",
});

export default function SubscriptionsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
