"use client";

import React, { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import type { NclexPathwayId } from "@/lib/frontend-data/types";
import { SupportMessagingView } from "./SupportMessagingView";

export function FloatingSupportWidget({ pathway }: { pathway: NclexPathwayId }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label="PrepFord Support Panel"
          className="fixed bottom-20 right-4 z-40 flex h-[520px] max-h-[calc(100vh-6rem)] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-[#D6E9E3] shadow-2xl dark:border-slate-700"
        >
          <SupportMessagingView
            pathway={pathway}
            variant="panel"
            onClosePanel={() => setOpen(false)}
          />
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close Support" : "Open PrepFord Support"}
        aria-expanded={open}
        className="fixed bottom-5 right-5 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-[#0A6265] px-4 text-xs font-bold text-white shadow-lg transition hover:bg-[#193B42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C58B43] cursor-pointer"
      >
        <MessageCircle className="h-4 w-4" />
        <span className="hidden sm:inline">Support</span>
      </button>
    </>
  );
}
