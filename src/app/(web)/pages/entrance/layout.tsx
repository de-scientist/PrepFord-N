import type { Metadata } from "next";
import { buildNoIndexMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildNoIndexMetadata({
  title: "Program Entrance",
  description: "Select an NCLEX learning pathway.",
});

export default function EntranceLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
