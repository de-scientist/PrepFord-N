"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FiX } from "react-icons/fi";
import { resolveNclexDashboardSlug } from "@/lib/config/nclexRouteBoundary";

// ─────────────────────────────────────────────────────────────────────────
// LOCAL STORAGE — Subscription Alert Suppression
// ─────────────────────────────────────────────────────────────────────────

const SUBSCRIPTION_ALERT_FOREVER_KEY = "exam_subscription_alert_dismiss_forever";

export function shouldSuppressSubscriptionAlert(examGuidId?: string | null): boolean {
    if (typeof window === "undefined") return true;
    try {
        if (localStorage.getItem(SUBSCRIPTION_ALERT_FOREVER_KEY) === "true") return true;
        if (examGuidId && localStorage.getItem(`${SUBSCRIPTION_ALERT_FOREVER_KEY}_${examGuidId}`) === "true") {
            return true;
        }
    } catch {
        // localStorage unavailable (SSR / privacy mode) — fail open, show the alert
    }
    return false;
}

export function suppressSubscriptionAlertForever(examGuidId?: string | null) {
    if (typeof window === "undefined") return;
    try {
        if (examGuidId) {
            localStorage.setItem(`${SUBSCRIPTION_ALERT_FOREVER_KEY}_${examGuidId}`, "true");
        } else {
            localStorage.setItem(SUBSCRIPTION_ALERT_FOREVER_KEY, "true");
        }
    } catch {
        // ignore
    }
}

// ─────────────────────────────────────────────────────────────────────────
// MODAL
// ─────────────────────────────────────────────────────────────────────────

export default function SubscriptionAlertModal({
    open,
    reason,
    onClose,
}: {
    open: boolean;
    reason: string | null;
    examGuidId?: string | null;
    onClose: (dontShowAgain: boolean) => void;
}) {
    const router = useRouter();
    const pathname = usePathname();
    const [dontShowAgain, setDontShowAgain] = useState(false);

    useEffect(() => {
        if (open) setDontShowAgain(false);
    }, [open]);

    if (!open) return null;

    const handleOpenSubscriptions = () => {
        const panel = resolveNclexDashboardSlug(pathname);
        if (!panel) return; // unsupported route — do not navigate
        router.push(`/dashboards/${panel}/vista/subscriptions/items`);
    };

    return (
        <div className="fixed inset-0 z-[10011] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl border border-[#478684]/30 bg-[#FBF9F4] dark:bg-[#142033] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">

                <div className="bg-[#12353B] px-4 py-3 flex items-center justify-between">
                    <h2 className="text-white text-lg font-bold">Subscription Required</h2>
                    <button
                        onClick={() => onClose(dontShowAgain)}
                        aria-label="Close"
                        className="
                        relative top-0 right-0 flex h-9 w-9 items-center justify-center rounded-xl border border-white/20
                        bg-white/10 text-white shadow-sm backdrop-blur-md transition-all duration-200 ease-out
                        hover:bg-white/20 active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#F4DCAE]
                    "
                    >
                        <FiX className="h-5 w-5" />
                    </button>
                </div>

                <div className="px-5 py-5 space-y-4 text-center">
                    <div className="text-5xl">🔒</div>
                    <p className="text-sm font-semibold text-[#12353B] dark:text-slate-200">
                        {reason ?? "You do not have access to full content for this exam."}
                    </p>

                    <button
                        onClick={handleOpenSubscriptions}
                        className="w-full py-2.5 rounded-xl bg-[#245558] hover:bg-[#12353B] text-white text-md font-bold transition"
                    >
                        View Subscription Plans &amp; Pricing
                    </button>

                    <button
                        onClick={() => onClose(dontShowAgain)}
                        className="w-full py-2 rounded-xl border border-[#478684]/40 bg-white dark:bg-slate-800 text-[#12353B] dark:text-slate-200 text-md font-medium hover:bg-[#F4DCAE]/40 transition"
                    >
                        Continue With Limited Access
                    </button>

                    <label className="flex items-center border border-slate-200 dark:border-slate-700 p-2 rounded-lg justify-center gap-2 text-xs text-slate-600 dark:text-slate-300 hover:bg-[#F4DCAE]/30 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={dontShowAgain}
                            onChange={(e) => setDontShowAgain(e.target.checked)}
                            className="accent-[#245558]"
                        />
                        Do Not Show This Again
                    </label>
                </div>
            </div>
        </div>
    );
}