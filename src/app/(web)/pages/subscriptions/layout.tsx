import type { Metadata } from "next";
import { buildPublicMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPublicMetadata({
  title: "NCLEX-RN & NCLEX-PN Subscription Plans",
  description:
    "Compare PrepFord NCLEX subscription plans for NCLEX-RN and NCLEX-PN candidates, including verified pricing, access durations, and assessment entitlements.",
  canonicalPath: "/pages/subscriptions",
});

export default function SubscriptionsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
