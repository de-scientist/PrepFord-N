import type { Metadata } from "next";
import { buildNoIndexMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildNoIndexMetadata({
  title: "Actions",
  description: "Internal action utility.",
});

export default function ActionsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
