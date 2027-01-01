"use client";

import { useThemeContext } from "@/lib/contexts/panel/layout/theme/PanelThemeContext";
import React, { useState } from "react";
import Link from "next/link";
import { APP_NAME } from "@/lib/config/config";
import Annex from "@/app/(web)/auth/modals/Annex";

const FOOTER_LINKS = [
  { href: "/pages/privacy-policy", label: "Privacy Policy" },
  { href: "/pages/terms-of-service", label: "Terms of Service" },
  { href: "/pages/contact-us", label: "Contact Us" },
  { href: "/pages/faqs", label: "Help & FAQs" },
];

export default function Footer() {
  const [annexOpen, setAnnexOpen] = useState(false);
  const { theme } = useThemeContext();

  const effectiveFooterTheme = theme.footer === "system" ? theme.global : theme.footer;
  const isLightFooter = effectiveFooterTheme === "light";

  const hoverColor = isLightFooter ? "hover:text-[#245558]" : "hover:text-blue-400";

  return (
    <footer
      className="w-full transition-all duration-300 ease-in-out border-t border-black/10 text-sm"
      style={{
        backgroundColor: "var(--footer-bg)",
        color: "var(--text-color)",
      }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-5 pb-20 md:pb-5 md:pr-36">
        <div className="flex flex-col items-center gap-3 md:flex-row md:justify-between">
          <span className="text-center opacity-70 md:text-left">
            &copy; {new Date().getFullYear()} {APP_NAME}. All rights reserved.
          </span>

          <button
            type="button"
            onClick={() => setAnnexOpen(true)}
            className="flex items-center gap-2 text-xs opacity-70 transition hover:text-red-700 hover:opacity-100"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-500 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
            </span>
            Powered By {APP_NAME} Team
          </button>

          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2"
          >
            {FOOTER_LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={`whitespace-nowrap opacity-80 transition hover:opacity-100 ${hoverColor}`}
              >
                {label}
              </Link>
            ))}
          </nav>

        </div>
      </div>
      
      <Annex isOpen={annexOpen} onClose={() => setAnnexOpen(false)} />

    </footer>
  );
}