"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical, Shield, Stethoscope, UserCheck } from "lucide-react";
import { getFrontendDataService } from "@/lib/frontend-data/service";
import type { DevUserRole } from "@/lib/frontend-data/types";

export function DevAuthQuickPanel() {
  const router = useRouter();
  const [busyRole, setBusyRole] = useState<DevUserRole | null>(null);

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
        <FlaskConical className="h-4 w-4 text-amber-700 dark:text-amber-300" />
        <span>Frontend Dev Mode — Simulated Identity Access</span>
      </div>
      <p className="mt-1 text-xs text-amber-900/85 dark:text-amber-100/80">
        Backend authentication is paused for Phase K. Select a development-only identity below to
        explore the full RN, PN, or Admin frontend experience (not production authentication).
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <button
          type="button"
          disabled={busyRole !== null}
          onClick={() => handleQuickSignIn("learner_rn", "/dashboards/nclex-rn")}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#142B4A] px-3 py-2 text-xs font-bold text-white hover:bg-[#1d3c66] disabled:opacity-60"
        >
          <Stethoscope className="h-3.5 w-3.5" />
          {busyRole === "learner_rn" ? "Entering..." : "NCLEX-RN Learner"}
        </button>
        <button
          type="button"
          disabled={busyRole !== null}
          onClick={() => handleQuickSignIn("learner_pn", "/dashboards/nclex-pn")}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3 py-2 text-xs font-bold text-white hover:bg-teal-600 disabled:opacity-60"
        >
          <UserCheck className="h-3.5 w-3.5" />
          {busyRole === "learner_pn" ? "Entering..." : "NCLEX-PN Learner"}
        </button>
        <button
          type="button"
          disabled={busyRole !== null}
          onClick={() => handleQuickSignIn("admin", "/dashboards/admin")}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
        >
          <Shield className="h-3.5 w-3.5 text-teal-600" />
          {busyRole === "admin" ? "Entering..." : "Admin Console"}
        </button>
      </div>
    </div>
  );
}
