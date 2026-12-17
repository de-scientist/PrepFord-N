"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Download, Smartphone, X } from "lucide-react";
import {
  createPwaInstallScheduler,
  DISMISS_MS,
  SNOOZE_MS,
  type PwaInstallScheduler,
} from "./pwa-install-scheduler";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export type BrowserInstallPlatform = "ios-safari" | "chromium" | "other";

export function detectInstallPlatform(): BrowserInstallPlatform {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent || "";
  const isIos = /iPad|iPhone|iPod/i.test(ua);
  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|Chrome/i.test(ua);
  if (isIos && isSafari) return "ios-safari";
  if (/Chrome|Edg|Android/i.test(ua)) return "chromium";
  return "other";
}

export function isRouteEligibleForInstallPrompt(pathname: string | null): boolean {
  if (!pathname) return true;
  if (pathname.startsWith("/auth")) return false;
  if (pathname.includes("/vista/exam")) return false;
  return true;
}

interface PwaInstallContextValue {
  isInstalled: boolean;
  canPromptNatively: boolean;
  platform: BrowserInstallPlatform;
  promptInstall: () => Promise<"accepted" | "dismissed" | "manual-instructions">;
  showManualInstructions: boolean;
  setShowManualInstructions: React.Dispatch<React.SetStateAction<boolean>>;
}

const PwaInstallContext = React.createContext<PwaInstallContextValue | null>(null);

export function usePwaInstall() {
  const ctx = React.useContext(PwaInstallContext);
  if (!ctx) {
    throw new Error("usePwaInstall must be used within PwaInstallProvider");
  }
  return ctx;
}

export function PwaInstallProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [deferredPrompt, setDeferredPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = React.useState(false);
  const [platform, setPlatform] = React.useState<BrowserInstallPlatform>("other");
  const [showContextualPrompt, setShowContextualPrompt] = React.useState(false);
  const [showManualInstructions, setShowManualInstructions] = React.useState(false);

  const schedulerRef = React.useRef<PwaInstallScheduler | null>(null);
  const isInstalledRef = React.useRef(false);
  const pathnameRef = React.useRef(pathname);
  pathnameRef.current = pathname;

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    setPlatform(detectInstallPlatform());

    const checkInstalled = () => {
      const standaloneMatch = window.matchMedia?.("(display-mode: standalone)")?.matches;
      const iosStandalone = (window.navigator as { standalone?: boolean }).standalone === true;
      return Boolean(standaloneMatch || iosStandalone);
    };

    if (checkInstalled()) {
      isInstalledRef.current = true;
      setIsInstalled(true);
      return;
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    let safeStorage: Storage | null = null;
    try {
      safeStorage = window.localStorage;
    } catch {
      safeStorage = null;
    }

    const scheduler = createPwaInstallScheduler({
      storage: safeStorage,
      isInstalled: () => isInstalledRef.current || checkInstalled(),
      isPlatformEligible: () => isRouteEligibleForInstallPrompt(pathnameRef.current),
      onVisibilityChange: (visible) => {
        setShowContextualPrompt(visible);
      },
    });
    schedulerRef.current = scheduler;

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      isInstalledRef.current = true;
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowManualInstructions(false);
      scheduler.handleInstalled();
      setShowContextualPrompt(false);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        scheduler.handleTabVisible();
      }
    };

    const onStorage = (e: StorageEvent) => {
      scheduler.handleStorageChange(e.key);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("storage", onStorage);

    // Delayed initial appearance so it never blocks first paint
    const initTimer = window.setTimeout(() => {
      scheduler.start();
    }, 1500);

    return () => {
      window.clearTimeout(initTimer);
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("storage", onStorage);
      scheduler.destroy();
      if (schedulerRef.current === scheduler) {
        schedulerRef.current = null;
      }
    };
  }, []);

  const dismissContextual = React.useCallback((durationMs: number) => {
    schedulerRef.current?.snooze(durationMs);
    setShowContextualPrompt(false);
  }, []);

  const promptInstall = React.useCallback(async (): Promise<
    "accepted" | "dismissed" | "manual-instructions"
  > => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        setDeferredPrompt(null);
        if (choice.outcome === "accepted") {
          isInstalledRef.current = true;
          setIsInstalled(true);
          schedulerRef.current?.handleInstalled();
          setShowContextualPrompt(false);
          return "accepted";
        }
        return "dismissed";
      } catch {
        setDeferredPrompt(null);
        setShowManualInstructions(true);
        return "manual-instructions";
      }
    }
    setShowManualInstructions(true);
    return "manual-instructions";
  }, [deferredPrompt]);

  const handleContextualInstall = React.useCallback(() => {
    schedulerRef.current?.dismissPermanently();
    setShowContextualPrompt(false);
    void promptInstall();
  }, [promptInstall]);

  const value = React.useMemo<PwaInstallContextValue>(
    () => ({
      isInstalled,
      canPromptNatively: Boolean(deferredPrompt),
      platform,
      promptInstall,
      showManualInstructions,
      setShowManualInstructions,
    }),
    [isInstalled, deferredPrompt, platform, promptInstall, showManualInstructions]
  );

  const routeAllowed = isRouteEligibleForInstallPrompt(pathname);

  return (
    <PwaInstallContext.Provider value={value}>
      {children}

      {showContextualPrompt && !isInstalled && routeAllowed && (
        <aside
          data-testid="pwa-contextual-prompt"
          aria-label="Install PrepFord App"
          className="fixed bottom-4 lg:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[min(368px,calc(100vw-1.5rem))] rounded-2xl border border-[#0A6265]/30 bg-white p-4 shadow-2xl text-slate-900 dark:border-teal-700/50 dark:bg-slate-900 dark:text-slate-100"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F1F6F4] text-[#0A6265] dark:bg-teal-950/60 dark:text-teal-300">
                <Smartphone className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xs font-bold text-[#193B42] dark:text-white">
                  Install PrepFord App
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  Add PrepFord to your home screen or desktop for faster access to your NCLEX-RN and NCLEX-PN workspace.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => dismissContextual(DISMISS_MS)}
              aria-label="Dismiss install prompt"
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <button
              type="button"
              data-testid="pwa-contextual-install-btn"
              onClick={handleContextualInstall}
              className="inline-flex items-center gap-1 rounded-lg bg-[#0A6265] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#193B42] transition cursor-pointer"
            >
              <Download className="w-3 h-3" aria-hidden="true" />
              Install
            </button>
            <button
              type="button"
              onClick={() => dismissContextual(SNOOZE_MS)}
              className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              Install Later
            </button>
            <button
              type="button"
              onClick={() => dismissContextual(DISMISS_MS)}
              className="text-[11px] text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 ml-auto cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </aside>
      )}

      {showManualInstructions && !isInstalled && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install PrepFord Instructions"
          data-testid="pwa-manual-instructions-dialog"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#193B42] dark:text-white">
                  Add PrepFord to Your Device
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Follow these quick steps to install PrepFord on your device:
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowManualInstructions(false)}
                aria-label="Close installation instructions"
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {platform === "ios-safari" ? (
              <ol className="list-decimal pl-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <li>
                  Tap the <strong className="text-slate-900 dark:text-white">Share</strong> button in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and tap <strong className="text-slate-900 dark:text-white">Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong className="text-slate-900 dark:text-white">Add</strong> to place PrepFord on your home screen.
                </li>
              </ol>
            ) : (
              <ol className="list-decimal pl-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <li>
                  Open your browser menu (⋮ or browser address bar install icon).
                </li>
                <li>
                  Select <strong className="text-slate-900 dark:text-white">Install PrepFord</strong>,{" "}
                  <strong className="text-slate-900 dark:text-white">Install App</strong>, or{" "}
                  <strong className="text-slate-900 dark:text-white">Add to Home Screen</strong>.
                </li>
                <li>
                  Confirm to launch PrepFord in its own dedicated window.
                </li>
              </ol>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowManualInstructions(false)}
                className="rounded-lg bg-[#0A6265] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#193B42] transition cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </PwaInstallContext.Provider>
  );
}
