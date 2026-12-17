import type { Metadata } from "next";
import { buildPublicMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPublicMetadata({
  title: "Contact & Candidate Support",
  description:
    "Contact PrepFord NCLEX support for account assistance, billing inquiries, technical assessment help, or nursing educator inquiries.",
  canonicalPath: "/pages/contact-us",
});

export default function ContactUsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
