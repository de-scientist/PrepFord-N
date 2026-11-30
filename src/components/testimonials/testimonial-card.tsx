"use client";

import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Quote, ChevronDown, ChevronUp, CheckCircle } from "lucide-react";
import { TestimonialAvatar } from "@/components/testimonials/testimonial-avatar";
import { cn } from "@/lib/utils/cn";

export interface TestimonialData {
  id: string;
  displayName: string;
  pathway: "RN" | "PN" | "Both";
  quote: string;
  avatarUrl?: string | null;
  outcomeVerified?: boolean;
  createdAt?: string;
  studyFocus?: string;
  role?: string;
}

interface TestimonialCardProps {
  testimonial: TestimonialData;
  isExpanded?: boolean;
  onToggleExpand?: (id: string) => void;
  className?: string;
}

export function TestimonialCard({
  testimonial,
  isExpanded = false,
  onToggleExpand,
  className = "",
}: TestimonialCardProps) {
  const { id, displayName, pathway, quote, avatarUrl, outcomeVerified, createdAt, studyFocus, role } = testimonial;

  const isLong = quote.length > 180;
  const displayQuote = isExpanded || !isLong ? quote : `${quote.slice(0, 180)}…`;

  const pathwayLabel = pathway === "Both" ? "NCLEX-RN & PN" : `NCLEX-${pathway}`;
  const isAnonymous = displayName.toLowerCase().includes("anonymous") || displayName.toLowerCase().includes("candidate");

  return (
    <Card
      className={cn(
        "border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between hover:border-[#0F766E]/50 transition-all shadow-xs hover:shadow-md",
        className
      )}
    >
      <CardContent className="pt-6 pb-6 flex flex-col justify-between h-full space-y-4">
        <div className="space-y-3">
          {/* Header: Quote Icon & Badges */}
          <div className="flex items-center justify-between gap-2">
            <Quote className="h-6 w-6 text-[#0F766E]/40 shrink-0" aria-hidden="true" />
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                {pathwayLabel}
              </span>
              {outcomeVerified && (
                <Badge
                  variant="outline"
                  className="border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-[11px] gap-1 px-1.5 py-0"
                >
                  <CheckCircle className="h-3 w-3" />
                  <span>Verified</span>
                </Badge>
              )}
            </div>
          </div>

          {/* Quote Body */}
          <blockquote className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-sans">
            &ldquo;{displayQuote}&rdquo;
          </blockquote>

          {isLong && (
            <button
              type="button"
              onClick={() => onToggleExpand?.(id)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:underline transition-colors pt-1 cursor-pointer"
            >
              <span>{isExpanded ? "Show less" : "Read full reflection"}</span>
              {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>

        {/* Footer: Candidate Information */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <TestimonialAvatar
              src={avatarUrl}
              displayName={displayName}
              isAnonymous={isAnonymous}
              size="sm"
            />
            <div className="min-w-0">
              <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">{displayName}</p>
              <p className="text-slate-500 dark:text-slate-400 text-[11px] truncate">
                {role || (pathway === "Both" ? "NCLEX Candidate" : `NCLEX-${pathway} Candidate`)}
                {studyFocus ? ` • ${studyFocus}` : ""}
              </p>
            </div>
          </div>
          {createdAt && (
            <time className="text-slate-400 text-[10px] shrink-0 font-mono">
              {new Date(createdAt).toLocaleDateString(undefined, {
                month: "short",
                year: "numeric",
              })}
            </time>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
