"use client";

import * as React from "react";
import { Download } from "lucide-react";
import { usePwaInstall } from "./PwaInstallProvider";

export function InstallAppButton({ className = "" }: { className?: string }) {
  const { isInstalled, promptInstall } = usePwaInstall();

  if (isInstalled) {
    return null;
  }

  return (
    <button
      type="button"
      data-testid="pwa-install-app-btn"
      onClick={() => void promptInstall()}
      className={`inline-flex h-9 items-center gap-1.5 rounded-full border border-[#0A6265]/35 bg-[#F1F6F4] px-4 text-xs font-semibold text-[#193B42] hover:bg-[#D6E9E3] transition cursor-pointer dark:border-teal-600/50 dark:bg-teal-950/50 dark:text-teal-200 ${className}`}
    >
      <Download className="h-3.5 w-3.5" aria-hidden="true" />
      <span>Install App</span>
    </button>
  );
}
