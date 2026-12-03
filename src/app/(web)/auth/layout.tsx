import type { Metadata } from "next";
import { APP_NAME } from "@/lib/config/config";

export const metadata: Metadata = {
  title: {
    default: "Candidate Sign In",
    template: `${APP_NAME} | %s`,
  },
  description: `Secure candidate authentication for ${APP_NAME}.`,
  robots: { index: false, follow: false },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
