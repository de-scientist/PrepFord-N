import type { Metadata } from "next";
import { buildPublicMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPublicMetadata({
  title: "Terms of Service",
  description:
    "Read the PrepFord NCLEX Terms of Service governing platform access, independent NCLEX-RN and NCLEX-PN study use, and assessment integrity.",
  canonicalPath: "/pages/terms-of-service",
});

export default function TermsOfServiceLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
