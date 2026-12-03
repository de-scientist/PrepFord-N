"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical, Stethoscope, UserCheck } from "lucide-react";
import { getFrontendDataService } from "@/lib/frontend-data/service";
import type { DevUserRole } from "@/lib/frontend-data/types";

const SHOW_DEV_AUTH_PANEL =
  process.env.NODE_ENV !== "production" ||
  process.env.NEXT_PUBLIC_ENABLE_DEV_AUTH === "true";

export function DevAuthQuickPanel() {
  const router = useRouter();
  const [busyRole, setBusyRole] = useState<DevUserRole | null>(null);

  if (!SHOW_DEV_AUTH_PANEL) {
    return null;
  }

  const handleQuickSignIn = async (role: DevUserRole, targetRoute: string) => {
    setBusyRole(role);
    try {
      await getFrontendDataService().signInAsDevRole(role);
      router.push(targetRoute);
    } finally {
      setBusyRole(null);
    }
  };

  return (
    <div className="mt-6 rounded-2xl border border-amber-300/80 bg-amber-50/80 p-4 dark:border-amber-500/40 dark:bg-amber-950/30">
      <div className="flex items-center gap-2 text-xs font-bold text-amber-950 dark:text-amber-200">
        <FlaskConical className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
        <span>Development Mode — Simulated Learner Preview</span>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-amber-900/85 dark:text-amber-100/80">
        Backend authentication is paused in this frontend build. Choose a simulated learner pathway
        below to explore PrepFord NCLEX (development preview only, not production authentication).
      </p>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled={busyRole !== null}
          onClick={() => handleQuickSignIn("learner_rn", "/dashboards/nclex-rn")}
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#142B4A] px-3 py-2 text-xs font-bold text-white hover:bg-[#1d3c66] disabled:opacity-60 cursor-pointer"
        >
          <Stethoscope className="h-3.5 w-3.5 shrink-0" />
          {busyRole === "learner_rn" ? "Entering NCLEX-RN..." : "Preview NCLEX-RN Learner"}
        </button>
        <button
          type="button"
          disabled={busyRole !== null}
          onClick={() => handleQuickSignIn("learner_pn", "/dashboards/nclex-pn")}
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3 py-2 text-xs font-bold text-white hover:bg-teal-600 disabled:opacity-60 cursor-pointer"
        >
          <UserCheck className="h-3.5 w-3.5 shrink-0" />
          {busyRole === "learner_pn" ? "Entering NCLEX-PN..." : "Preview NCLEX-PN Learner"}
        </button>
      </div>
    </div>
  );
}
