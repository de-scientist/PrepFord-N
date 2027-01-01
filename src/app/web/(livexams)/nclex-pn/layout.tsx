import type { Metadata } from "next";
import { APP_TITLE } from "@/lib/config/config";

export const metadata: Metadata = {
  title: {
    default: `${APP_TITLE} | NCLEX-PN Exam Session`,
    template: `${APP_TITLE} | %s`,
  },
  description: `NCLEX-PN exam session, review, and tutor workspace on ${APP_TITLE}.`,
  robots: { index: false, follow: false },
};

export default function NclexPnLiveExamLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
