import type { Metadata } from "next";
import { buildPublicMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPublicMetadata({
  title: "NCLEX Learning Hub & Study Articles",
  description:
    "Explore NCLEX-RN and NCLEX-PN preparation guides, Next Generation NCLEX clinical judgment strategies, and nursing study resources from PrepFord NCLEX.",
  canonicalPath: "/pages/blogs",
  imagePath: "/images/blog/prepford-blog-hero.jpg",
  imageAlt: "PrepFord NCLEX Learning Hub",
});

export default function BlogsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
