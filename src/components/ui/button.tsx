"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | "default"
    | "primary"
    | "blue"
    | "destructive"
    | "outline"
    | "secondary"
    | "ghost"
    | "link"
    | "white"
    | "prepford"
    | "prepford-secondary"
    | "prepford-gold"
    | "prepford-outline";
  size?: "default" | "sm" | "lg" | "icon";
  asChild?: boolean;
}

const variants = {
  default: "bg-[#142B4A] text-white hover:bg-[#142B4A]/90 shadow-sm",
  primary: "bg-[#142B4A] text-white hover:bg-[#142B4A]/90 shadow-sm",
  blue: "bg-blue-600 text-white hover:bg-blue-700 shadow-sm",
  destructive: "bg-red-600 text-white hover:bg-red-700 shadow-sm",
  outline: "border border-slate-300 dark:border-slate-700 bg-transparent text-foreground hover:bg-slate-100 dark:hover:bg-slate-800 shadow-sm",
  secondary: "bg-[#0F766E] text-white hover:bg-[#115E59] shadow-sm",
  ghost: "text-inherit hover:bg-white/10 dark:hover:bg-slate-800",
  link: "text-[#0F766E] underline-offset-4 hover:underline",
  white: "bg-white !text-[#142B4A] hover:bg-slate-100 shadow-md",
  prepford: "bg-[#245558] text-white hover:bg-[#12353B] shadow-sm focus-visible:ring-[#245558]",
  "prepford-secondary": "bg-[#478684] text-white hover:bg-[#245558] shadow-sm focus-visible:ring-[#478684]",
  "prepford-gold": "bg-[#C79C5E] text-[#12353B] hover:bg-[#F4DCAE] shadow-sm focus-visible:ring-[#C79C5E]",
  "prepford-outline": "border border-[#245558]/40 bg-[#FBF9F4] text-[#12353B] hover:bg-[#F4DCAE]/40 dark:bg-transparent dark:text-[#F4DCAE] dark:border-[#478684]/50 dark:hover:bg-[#245558]/30 shadow-sm",
};

const sizes = {
  default: "h-10 px-4 py-2",
  sm: "h-9 rounded-md px-3 text-xs",
  lg: "h-11 rounded-md px-6 text-base",
  icon: "h-10 w-10",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", asChild = false, children, ...props }, ref) => {
    const combinedClassName = cn(
      "inline-flex items-center justify-center whitespace-nowrap rounded-xl text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60 cursor-pointer",
      variants[variant],
      sizes[size],
      className
    );

    if (asChild && React.isValidElement(children)) {
      const child = children as React.ReactElement<{ className?: string }>;
      return React.cloneElement(child, {
        className: cn(combinedClassName, child.props?.className),
      });
    }

    return (
      <button ref={ref} className={combinedClassName} {...props}>
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
