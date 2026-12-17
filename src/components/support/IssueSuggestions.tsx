"use client";

import React from "react";
import { SUPPORT_ISSUE_SUGGESTIONS } from "@/lib/support/service";

export function IssueSuggestions({
  onSelect,
}: {
  onSelect: (suggestion: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        Quick Issue Suggestions (click to add to message)
      </p>
      <div className="flex flex-wrap gap-1.5">
        {SUPPORT_ISSUE_SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => onSelect(suggestion)}
            className="rounded-full border border-[#D6E9E3] bg-[#F1F6F4] px-2.5 py-1 text-left text-[11px] font-medium text-[#193B42] transition hover:border-[#0A6265] hover:bg-[#D6E9E3]/60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}
