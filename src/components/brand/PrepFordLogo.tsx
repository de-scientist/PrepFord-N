"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils/cn";

export interface PrepFordLogoProps {
  variant?: "full" | "icon" | "wordmark";
  size?: "sm" | "md" | "lg";
  pathwayLabel?: "NCLEX-RN" | "NCLEX-PN";
  href?: string | null;
  className?: string;
  onDark?: boolean;
}

const SIZE_MAP = {
  sm: { icon: 28, imgClass: "h-7 w-7", title: "text-sm", subtitle: "text-[9px]" },
  md: { icon: 36, imgClass: "h-9 w-9", title: "text-base", subtitle: "text-[10px]" },
  lg: { icon: 44, imgClass: "h-11 w-11", title: "text-lg", subtitle: "text-[11px]" },
} as const;

/**
 * Reusable PrepFord brand mark and wordmark component.
 * Ensures consistent logo asset path, aspect ratio, contrast, and optional pathway pill.
 */
export function PrepFordLogo({
  variant = "full",
  size = "md",
  pathwayLabel,
  href = "/",
  className,
  onDark = false,
}: PrepFordLogoProps) {
  const cfg = SIZE_MAP[size];

  const content = (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      {variant !== "wordmark" && (
        <span
          className={cn(
            "inline-flex items-center justify-center rounded-xl shrink-0 overflow-hidden",
            onDark ? "bg-white/95 p-0.5 shadow-sm" : "bg-transparent"
          )}
        >
          <Image
            src={BRAND.logo.assetPath}
            alt={BRAND.logo.alt}
            width={cfg.icon}
            height={cfg.icon}
            className={cn(cfg.imgClass, "object-contain rounded-lg")}
          />
        </span>
      )}

      {variant !== "icon" && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              cfg.title,
              "font-extrabold tracking-tight",
              onDark ? "text-white" : "text-[#12353B] dark:text-white"
            )}
          >
            PrepFord
          </span>
          <span
            className={cn(
              cfg.subtitle,
              "font-bold uppercase tracking-widest mt-0.5",
              onDark ? "text-[#F4DCAE]" : "text-[#478684] dark:text-[#F4DCAE]"
            )}
          >
            NCLEX
          </span>
        </span>
      )}

      {pathwayLabel && (
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide",
            pathwayLabel === "NCLEX-RN"
              ? "bg-[#245558]/10 text-[#245558] border border-[#245558]/25 dark:bg-[#478684]/20 dark:text-[#F4DCAE] dark:border-[#478684]/40"
              : "bg-[#F4DCAE]/60 text-[#12353B] border border-[#C79C5E]/40 dark:bg-[#C79C5E]/20 dark:text-[#F4DCAE] dark:border-[#C79C5E]/40"
          )}
        >
          {pathwayLabel}
        </span>
      )}
    </span>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      aria-label={`${BRAND.fullName} home`}
      className="inline-flex items-center rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#245558] focus-visible:ring-offset-2"
    >
      {content}
    </Link>
  );
}
