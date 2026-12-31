import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "secondary" | "destructive" | "outline" | "success" | "prepford" | "prepford-gold";
}

const variants = {
  default: "bg-[#142B4A] text-white hover:bg-[#142B4A]/80",
  secondary: "bg-[#0F766E] text-white hover:bg-[#0F766E]/80",
  destructive: "bg-red-600 text-white hover:bg-red-700",
  outline: "border border-slate-300 dark:border-slate-700 text-foreground",
  success: "border-transparent bg-emerald-600 text-white",
  prepford: "border-[#245558]/25 bg-[#245558] text-white",
  "prepford-gold": "border-[#C79C5E]/40 bg-[#F4DCAE] text-[#12353B]",
};

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
