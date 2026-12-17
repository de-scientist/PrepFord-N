// src/app/dashboards/nclex-pn/layout.tsx

import Footer from "./includes/footer/Footer";
import ScrollToTopButton from "@/components/common/ScrollToTopButton";
import DashboardPreloader from "@/components/common/dashboards/elements/DashboardPreloader";
import { PrepFordWorkspaceNav } from "@/components/dashboards/learner/PrepFordWorkspaceNav";
import { PrepFordDashboardSidebar } from "@/components/dashboards/learner/PrepFordDashboardSidebar";
import { DashboardSidebarProvider } from "@/components/dashboards/learner/DashboardSidebarContext";
import { PrepFordAiProvider } from "@/components/ai/PrepFordAiContext";
import { PrepFordAiDrawer } from "@/components/ai/PrepFordAiDrawer";
import { FloatingSupportWidget } from "@/components/support/FloatingSupportWidget";
import type { Metadata } from "next";
import { APP_TITLE } from "@/lib/config/config";

export const metadata: Metadata = {
  title: {
    default: "NCLEX-PN Dashboard",
    template: `${APP_TITLE} | %s`,
  },
  description: `NCLEX-PN learner workspace on ${APP_TITLE}.`,
  robots: { index: false, follow: false },
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardPreloader>
      <PrepFordAiProvider pathway="NCLEX_PN">
        <DashboardSidebarProvider>
          <div className="flex min-h-screen flex-col bg-background text-foreground transition-colors duration-300">
            <PrepFordWorkspaceNav pathwaySlug="nclex-pn" />

            <div className="flex min-w-0 flex-1">
              <PrepFordDashboardSidebar pathwaySlug="nclex-pn" />
              <div className="flex min-w-0 flex-1 flex-col">
                <main className="flex-1 bg-background text-foreground transition-colors duration-300">
                  {children}
                </main>
                <Footer />
              </div>
            </div>

            <ScrollToTopButton />
            <PrepFordAiDrawer />
            <FloatingSupportWidget pathway="NCLEX_PN" />
          </div>
        </DashboardSidebarProvider>
      </PrepFordAiProvider>
    </DashboardPreloader>
  );
}
