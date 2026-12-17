import type { Metadata } from "next";
import { buildNoIndexMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildNoIndexMetadata({
  title: "Create Assessment",
  description: "Internal assessment creation utility.",
});

export default function CreateLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
