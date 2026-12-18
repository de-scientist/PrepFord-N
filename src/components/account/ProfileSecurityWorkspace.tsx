"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { CreditCard, Laptop, Save, Shield, Sliders, User } from "lucide-react";
import { getFrontendDataService } from "@/lib/frontend-data/service";
import type {
  FrontendSecuritySession,
  FrontendUserProfile,
  PathwaySlug,
} from "@/lib/frontend-data/types";
import { DevSimulationBanner, EmptyState, ErrorState, LoadingCardSkeleton } from "@/components/ui/state-views";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function ProfileSecurityWorkspace({ pathwaySlug }: { pathwaySlug: PathwaySlug }) {
  const base = `/dashboards/${pathwaySlug}`;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState("personal");
  const [user, setUser] = useState<FrontendUserProfile | null>(null);
  const [sessions, setSessions] = useState<FrontendSecuritySession[]>([]);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    const syncHashTab = () => {
      if (typeof window === "undefined") return;
      const hash = window.location.hash.toLowerCase();
      if (hash === "#settings" || hash === "#preferences") {
        setTab("preferences");
      } else if (hash === "#security") {
        setTab("security");
      } else if (hash === "#subscription") {
        setTab("subscription");
      }
    };
    syncHashTab();
    window.addEventListener("hashchange", syncHashTab);
    return () => window.removeEventListener("hashchange", syncHashTab);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const svc = getFrontendDataService();
      const [u, s] = await Promise.all([svc.getActiveUser(), svc.listSecuritySessions()]);
      setUser(u);
      setSessions(s);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your account profile from the backend."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const updated = await getFrontendDataService().updateUserProfile(user);
      setUser(updated);
      setSavedNotice("Profile and preferences saved.");
      window.setTimeout(() => setSavedNotice(null), 3000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save profile changes."
      );
    }
  };

  const handleRevokeSession = async (id: string) => {
    await getFrontendDataService().revokeSecuritySession(id);
    setSessions((prev) => prev.filter((s) => s.id !== id || s.isCurrent));
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <LoadingCardSkeleton rows={4} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <ErrorState
          title="Unable to Load Account Profile"
          description={error}
          onRetry={loadData}
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <EmptyState
          title="Sign In Required"
          description="Sign in to view your PrepFord learner profile, preferences, and active security sessions."
          action={
            <Link
              href="/auth/login"
              className="inline-flex items-center rounded-xl bg-[#0A6265] px-4 py-2 text-xs font-bold text-white hover:bg-[#193B42]"
            >
              Sign In
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      <DevSimulationBanner
        title="Account Profile & Security Settings (Dev Mode)"
        description="Updates are persisted to non-sensitive local development state only."
      />

      <header className="flex items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#142B4A] text-lg font-extrabold text-white dark:bg-teal-600">
          {user.avatarInitials}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{user.fullName}</h1>
          <p className="text-xs text-slate-500">
            {user.email} · {user.pathway === "NCLEX_RN" ? "NCLEX-RN" : "NCLEX-PN"} Pathway
          </p>
        </div>
      </header>

      {savedNotice && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200"
        >
          {savedNotice}
        </div>
      )}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList ariaLabel="Profile sections">
          <TabsTrigger value="personal">
            <User className="h-4 w-4" /> Personal
          </TabsTrigger>
          <TabsTrigger value="preferences">
            <Sliders className="h-4 w-4" /> Preferences
          </TabsTrigger>
          <TabsTrigger value="subscription">
            <CreditCard className="h-4 w-4" /> Subscription
          </TabsTrigger>
          <TabsTrigger value="security">
            <Shield className="h-4 w-4" /> Security & Sessions
          </TabsTrigger>
        </TabsList>

        <TabsContent value="personal" className="mt-4">
          <form
            onSubmit={handleSaveProfile}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Full Name
                </label>
                <input
                  type="text"
                  value={user.fullName}
                  onChange={(e) => setUser({ ...user, fullName: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Nursing School / Cohort
                </label>
                <input
                  type="text"
                  value={user.schoolOrProgram}
                  onChange={(e) => setUser({ ...user, schoolOrProgram: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Target Licensure Exam Date
                </label>
                <input
                  type="date"
                  value={user.targetExamDate}
                  onChange={(e) => setUser({ ...user, targetExamDate: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-600"
            >
              <Save className="h-4 w-4" /> Save Profile
            </button>
          </form>
        </TabsContent>

        <TabsContent value="preferences" className="mt-4">
          <form
            onSubmit={handleSaveProfile}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Daily Study Goal (minutes)
              </label>
              <input
                type="number"
                min={15}
                max={300}
                value={user.preferences.dailyStudyGoalMinutes}
                onChange={(e) =>
                  setUser({
                    ...user,
                    preferences: {
                      ...user.preferences,
                      dailyStudyGoalMinutes: Number(e.target.value) || 45,
                    },
                  })
                }
                className="mt-1.5 w-40 rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            {(
              [
                { key: "calmTimerDefault", label: "Use collapsible calm timer by default in exams" },
                { key: "immediateTutorRationales", label: "Default StandAlone practice to Tutor Mode" },
                { key: "emailReminders", label: "Enable daily spaced-repetition study reminders" },
              ] as const
            ).map((pref) => (
              <label key={pref.key} className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={user.preferences[pref.key]}
                  onChange={(e) =>
                    setUser({
                      ...user,
                      preferences: { ...user.preferences, [pref.key]: e.target.checked },
                    })
                  }
                  className="h-4 w-4 rounded accent-teal-600"
                />
                {pref.label}
              </label>
            ))}

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-600"
            >
              <Save className="h-4 w-4" /> Save Preferences
            </button>
          </form>
        </TabsContent>

        <TabsContent value="subscription" className="mt-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              Active Dev Preview Entitlement
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              {user.planName}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Status: {user.planStatus.toUpperCase()}
              {user.planRenewsOn ? ` · Simulated Renewal: ${user.planRenewsOn}` : ""}
            </p>
            <Link
              href={`${base}/vista/subscriptions`}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#142B4A] px-4 py-2 text-xs font-bold text-white hover:bg-[#1e3d68] dark:bg-teal-600"
            >
              Compare & Preview Plans
            </Link>
          </div>
        </TabsContent>

        <TabsContent value="security" className="mt-4">
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Active Device Sessions ({sessions.length})
            </h2>
            {sessions.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex items-center gap-3">
                  <Laptop className="h-5 w-5 text-teal-600" />
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{s.device}</p>
                    <p className="text-xs text-slate-500">
                      {s.location} · {s.lastActive}
                    </p>
                  </div>
                </div>
                {s.isCurrent ? (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
                    Current Session
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleRevokeSession(s.id)}
                    className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300"
                  >
                    Revoke Session
                  </button>
                )}
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
