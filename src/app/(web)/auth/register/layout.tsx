import type { Metadata } from "next";
import { APP_NAME } from "@/lib/config/config";

export const metadata: Metadata = {
  title: "Create Candidate Account",
  description: `Create an independent ${APP_NAME} candidate account for NCLEX-RN or NCLEX-PN exam preparation.`,
  robots: { index: false, follow: false },
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
