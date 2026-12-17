import type { Metadata } from "next";
import { buildPublicMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPublicMetadata({
  title: "Privacy Policy",
  description:
    "Read the PrepFord NCLEX Privacy Policy explaining how candidate account data, study progress, and session security are handled.",
  canonicalPath: "/pages/privacy-policy",
});

export default function PrivacyPolicyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
