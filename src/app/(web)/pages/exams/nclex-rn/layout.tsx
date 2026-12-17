import type { Metadata } from "next";
import { APP_NAME } from "@/lib/config/config";

export const metadata: Metadata = {
  title: "NCLEX-RN Practice Tests",
  description: `${APP_NAME} NCLEX-RN practice tests with realistic questions and detailed rationales to help you pass the licensure exam.`,
  alternates: { canonical: "/nclex-rn" },
  robots: { index: false, follow: true },
  openGraph: { title: "NCLEX-RN Practice Tests", url: "/nclex-rn" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}