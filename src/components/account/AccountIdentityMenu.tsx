"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  CreditCard,
  HelpCircle,
  KeyRound,
  LogOut,
  Settings,
  User as UserIcon,
} from "lucide-react";

export interface AccountIdentityUser {
  fullName?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  avatarInitials?: string | null;
  pathwayLabel?: string | null;
}

export interface AccountMenuLinkItem {
  id: string;
  label: string;
  href: string;
  icon: "profile" | "settings" | "password" | "billing" | "support";
}

export interface AccountBrandTheme {
  accentBgClass: string;
  accentTextClass: string;
  ringClass: string;
  badgeClass: string;
}

const DEFAULT_PREPFORD_THEME: AccountBrandTheme = {
  accentBgClass: "bg-[#0A6265] text-white",
  accentTextClass: "text-[#0A6265] dark:text-teal-400",
  ringClass: "focus-visible:ring-[#0A6265]",
  badgeClass: "bg-[#F1F6F4] text-[#193B42] dark:bg-teal-950/60 dark:text-teal-200",
};

export const QUIZNURSE_ACCOUNT_THEME: AccountBrandTheme = {
  accentBgClass: "bg-teal-600 text-white",
  accentTextClass: "text-teal-700 dark:text-teal-300",
  ringClass: "focus-visible:ring-teal-500",
  badgeClass: "bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:text-teal-200",
};

/**
 * Derives up to 2 uppercase initials from the learner's full name or email.
 * Returns null when no meaningful name/email is available so callers can render a neutral icon.
 */
export function deriveAccountInitials(
  fullName?: string | null,
  email?: string | null
): string | null {
  const name = (fullName ?? "").trim();
  if (name) {
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    if (parts[0].length >= 2) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return parts[0][0].toUpperCase();
  }

  const mail = (email ?? "").trim();
  if (mail && mail.includes("@")) {
    const local = mail.split("@")[0];
    if (local.length >= 2) return local.slice(0, 2).toUpperCase();
    if (local.length === 1) return local[0].toUpperCase();
  }
  return null;
}

const MENU_ICON_MAP = {
  profile: UserIcon,
  settings: Settings,
  password: KeyRound,
  billing: CreditCard,
  support: HelpCircle,
};

export function AccountIdentityMenu({
  user,
  items,
  onSignOut,
  theme = DEFAULT_PREPFORD_THEME,
}: {
  user: AccountIdentityUser | null;
  items: AccountMenuLinkItem[];
  onSignOut: () => void | Promise<void>;
  theme?: AccountBrandTheme;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setImgFailed(false);
  }, [user?.avatarUrl]);

  const closeMenu = useCallback((returnFocus = false) => {
    setOpen(false);
    if (returnFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        closeMenu(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu(true);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, closeMenu]);

  const handleMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const focusable = Array.from(
      e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')
    );
    if (focusable.length === 0) return;
    const currentIndex = focusable.indexOf(document.activeElement as HTMLElement);

    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = focusable[(currentIndex + 1) % focusable.length];
      next?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev =
        focusable[(currentIndex - 1 + focusable.length) % focusable.length];
      prev?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      focusable[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      focusable[focusable.length - 1]?.focus();
    }
  };

  const displayName = user?.fullName?.trim() || user?.email?.trim() || "Learner Account";
  const initials =
    user?.avatarInitials?.trim() ||
    deriveAccountInitials(user?.fullName, user?.email);
  const showImage = Boolean(user?.avatarUrl && !imgFailed);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        data-testid="account-menu-trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${displayName}`}
        className={`inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 ${theme.ringClass} dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 cursor-pointer`}
      >
        <span
          className={`relative flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full text-[11px] font-bold ${theme.accentBgClass}`}
        >
          {showImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user!.avatarUrl!}
              alt={displayName}
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : initials ? (
            <span>{initials}</span>
          ) : (
            <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </span>

        <span className="hidden sm:inline max-w-[130px] truncate">
          {displayName}
        </span>

        <ChevronDown
          className={`h-3.5 w-3.5 text-slate-500 transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Learner account menu"
          data-testid="account-menu-dropdown"
          onKeyDown={handleMenuKeyDown}
          className="absolute right-0 z-50 mt-2 w-64 max-w-[calc(100vw-1rem)] origin-top-right rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
        >
          {/* Identity Summary Header */}
          <div className="mb-1 rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/70">
            <div className="flex items-center gap-2.5">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-bold ${theme.accentBgClass}`}
              >
                {showImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user!.avatarUrl!}
                    alt={displayName}
                    onError={() => setImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : initials ? (
                  <span>{initials}</span>
                ) : (
                  <UserIcon className="h-4 w-4" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                  {displayName}
                </p>
                {user?.email && (
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {user.email}
                  </p>
                )}
                {user?.pathwayLabel && (
                  <span
                    className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${theme.badgeClass}`}
                  >
                    {user.pathwayLabel}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Navigation Items */}
          <div className="space-y-0.5 py-1">
            {items.map((item) => {
              const Icon = MENU_ICON_MAP[item.icon];
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  role="menuitem"
                  onClick={(e) => {
                    e.preventDefault();
                    closeMenu(false);
                    router.push(item.href);
                  }}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 ${theme.ringClass} dark:text-slate-200 dark:hover:bg-slate-800`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${theme.accentTextClass}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Sign Out */}
          <div className="mt-1 border-t border-slate-100 pt-1 dark:border-slate-800">
            <button
              type="button"
              role="menuitem"
              data-testid="account-menu-signout"
              onClick={() => {
                closeMenu(false);
                void onSignOut();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:text-rose-400 dark:hover:bg-rose-950/40 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
