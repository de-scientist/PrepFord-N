"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import Navbar from "@/app/(web)/includes/navbar";
import Footer from "@/app/(web)/includes/footer";
import ScrollToTopButton from "@/components/common/ScrollToTopButton";

const FULL_PAGE_AUTH_PATHS = ["/auth/login", "/auth/register"];

function isFullPageAuthRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return FULL_PAGE_AUTH_PATHS.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function WebChromeShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (isFullPageAuthRoute(pathname)) {
    return <div className="min-h-screen w-full">{children}</div>;
  }

  return (
    <>
      <Navbar />
      <main className="flex-grow px-0 sm:px-0 lg:px-0">{children}</main>
      <Footer />
      <ScrollToTopButton />
    </>
  );
}
