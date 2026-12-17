import type { Metadata } from "next";
import { buildNoIndexMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildNoIndexMetadata({
  title: "Search Resources",
  description: "Search PrepFord NCLEX resources.",
});

export default function SeekLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
