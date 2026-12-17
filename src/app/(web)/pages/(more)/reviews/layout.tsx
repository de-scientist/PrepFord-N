import type { Metadata } from "next";
import { buildPublicMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPublicMetadata({
  title: "Candidate Experience & Platform Overview",
  description:
    "Learn how nursing candidates use PrepFord NCLEX for NCLEX-RN and NCLEX-PN clinical judgment practice, CAT simulations, and structured study notes.",
  canonicalPath: "/pages/reviews",
  imagePath: "/images/testimonials/prepford-testimonials-hero.jpg",
  imageAlt: "PrepFord NCLEX Candidate Experience",
});

export default function ReviewsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
