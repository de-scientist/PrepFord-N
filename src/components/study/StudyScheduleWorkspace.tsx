"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, Clock, RefreshCw, Sparkles } from "lucide-react";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import { pathwayFromSlug } from "@/lib/frontend-data/service";
import type { PathwaySlug } from "@/lib/frontend-data/types";
import { PrepFordPageHeader, PrepFordStatTile } from "@/components/learner/PrepFordDesignSystem";
import { ProgressBar } from "@/components/ui/progress";

interface StudyTask {
  id: string;
  dateKey: string;
  category: "Subject" | "Questions" | "Flashcards" | "Case Study" | "Video";
  title: string;
  minutes: number;
  href: string;
  completed: boolean;
}

interface ScheduleConfig {
  startDate: string;
  examDate: string;
  dailyMinutes: number;
  studyDays: number[]; // 0=Sun..6=Sat
  tasks: StudyTask[];
}

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function defaultExamDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 28);
  return d.toISOString().slice(0, 10);
}

function buildGeneratedTasks(
  base: string,
  profileName: string,
  config: Omit<ScheduleConfig, "tasks">,
  preserveCompletedIds: Set<string> = new Set()
): StudyTask[] {
  const start = new Date(`${config.startDate}T00:00:00`);
  const end = new Date(`${config.examDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return [];
  }

  const templates: Omit<StudyTask, "id" | "dateKey" | "completed">[] = [
    {
      category: "Subject",
      title: `${profileName} High-Yield Subject Review`,
      minutes: Math.max(15, Math.round(config.dailyMinutes * 0.35)),
      href: `${base}/vista/learning/subjects/distinct/overview`,
    },
    {
      category: "Questions",
      title: "Focused StandAlone Question Drill (10 items)",
      minutes: Math.max(15, Math.round(config.dailyMinutes * 0.35)),
      href: `${base}/vista/assessment/standalone`,
    },
    {
      category: "Flashcards",
      title: "SM-2 Spaced Repetition Flashcard Session",
      minutes: Math.max(10, Math.round(config.dailyMinutes * 0.15)),
      href: `${base}/vista/study/flashcards`,
    },
    {
      category: "Case Study",
      title: "Unfolding Clinical Judgment Case Walkthrough",
      minutes: Math.max(10, Math.round(config.dailyMinutes * 0.15)),
      href: `${base}/vista/study/case-studies`,
    },
    {
      category: "Video",
      title: "Clinical Strategy Video Review",
      minutes: Math.max(10, Math.round(config.dailyMinutes * 0.2)),
      href: `${base}/vista/study/videos`,
    },
  ];

  const tasks: StudyTask[] = [];
  const cursor = new Date(start);
  let dayIdx = 0;

  while (cursor <= end && tasks.length < 120) {
    const dow = cursor.getDay();
    if (config.studyDays.includes(dow)) {
      const dateKey = cursor.toISOString().slice(0, 10);
      const t1 = templates[dayIdx % templates.length];
      const t2 = templates[(dayIdx + 1) % templates.length];
      for (const [slot, tpl] of [t1, t2].entries()) {
        const id = `${dateKey}-${slot}-${tpl.category.toLowerCase()}`;
        tasks.push({
          ...tpl,
          id,
          dateKey,
          completed: preserveCompletedIds.has(id),
        });
      }
      dayIdx += 1;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return tasks;
}

export function StudyScheduleWorkspace({
  pathwaySlug,
}: {
  pathwaySlug: PathwaySlug;
}) {
  const pathway = pathwayFromSlug(pathwaySlug);
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];
  const base = `/dashboards/${pathwaySlug}`;
  const storageKey = `prepford:study-schedule:${pathway}`;
  const todayKey = new Date().toISOString().slice(0, 10);

  const [config, setConfig] = useState<ScheduleConfig>(() => {
    const initial = {
      startDate: todayKey,
      examDate: defaultExamDate(),
      dailyMinutes: 60,
      studyDays: [1, 2, 3, 4, 5],
    };
    return {
      ...initial,
      tasks: buildGeneratedTasks(base, profile.shortLabel, initial),
    };
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as ScheduleConfig;
        if (parsed && Array.isArray(parsed.tasks)) {
          setConfig(parsed);
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }, [storageKey]);

  const persist = (next: ScheduleConfig) => {
    setConfig(next);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore storage write errors
      }
    }
  };

  const toggleDay = (dow: number) => {
    const exists = config.studyDays.includes(dow);
    const nextDays = exists
      ? config.studyDays.filter((d) => d !== dow)
      : [...config.studyDays, dow].sort((a, b) => a - b);
    const safeDays = nextDays.length > 0 ? nextDays : [dow];
    const completedIds = new Set(config.tasks.filter((t) => t.completed).map((t) => t.id));
    const nextBase = { ...config, studyDays: safeDays };
    persist({
      ...nextBase,
      tasks: buildGeneratedTasks(base, profile.shortLabel, nextBase, completedIds),
    });
  };

  const handleRegenerate = (fromToday = false) => {
    const completedIds = new Set(config.tasks.filter((t) => t.completed).map((t) => t.id));
    const nextBase = {
      ...config,
      startDate: fromToday ? todayKey : config.startDate,
    };
    persist({
      ...nextBase,
      tasks: buildGeneratedTasks(base, profile.shortLabel, nextBase, completedIds),
    });
  };

  const toggleTask = (taskId: string) => {
    persist({
      ...config,
      tasks: config.tasks.map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t
      ),
    });
  };

  const stats = useMemo(() => {
    const total = config.tasks.length;
    const completed = config.tasks.filter((t) => t.completed).length;
    const overdue = config.tasks.filter((t) => !t.completed && t.dateKey < todayKey).length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, overdue, pct };
  }, [config.tasks, todayKey]);

  const upcomingDays = useMemo(() => {
    const byDate = new Map<string, StudyTask[]>();
    for (const t of config.tasks) {
      const list = byDate.get(t.dateKey) ?? [];
      list.push(t);
      byDate.set(t.dateKey, list);
    }
    return Array.from(byDate.entries()).slice(0, 14);
  }, [config.tasks]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <PrepFordPageHeader
        eyebrow={`${profile.shortLabel} Study Planner`}
        title="Personalized Study Schedule"
        description="Configure your target exam date, available study days, and daily study duration. Unfinished past tasks can be rebalanced forward at any time."
        breadcrumbs={[
          { label: "Dashboard", href: base },
          { label: "Study Library", href: `${base}/vista/study/hub` },
          { label: "Study Schedule" },
        ]}
        actions={
          <button
            type="button"
            onClick={() => handleRegenerate(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A6265] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#193B42] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Rebalance from Today
          </button>
        }
      />

      <div
        role="note"
        className="rounded-xl border border-[#C58B43]/35 bg-[#F5EDE2]/70 px-4 py-2.5 text-xs text-[#193B42] dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-100"
      >
        <span className="font-bold">Local Browser Storage:</span> Your study schedule preferences and task completions are saved locally in this browser for {profile.shortLabel}. Cross-device synchronization requires a backend schedule endpoint.
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <PrepFordStatTile
          label="Completed Tasks"
          value={`${stats.completed}/${stats.total}`}
          sublabel={`${stats.pct}% of scheduled plan`}
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
          tone="teal"
        />
        <PrepFordStatTile
          label="Overdue Tasks"
          value={stats.overdue}
          sublabel={stats.overdue > 0 ? "Use Rebalance from Today to reschedule" : "All caught up"}
          icon={<Clock className="h-4 w-4" aria-hidden="true" />}
          tone={stats.overdue > 0 ? "gold" : "navy"}
        />
        <PrepFordStatTile
          label="Target Exam Date"
          value={config.examDate}
          sublabel={`${config.dailyMinutes} min/study day`}
          icon={<Calendar className="h-4 w-4" aria-hidden="true" />}
          tone="navy"
        />
      </section>

      {/* Schedule Settings */}
      <section className="rounded-2xl border border-[#D6E9E3] bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-sm font-bold text-[#193B42] dark:text-white">Schedule Preferences</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Study Start Date
            <input
              type="date"
              value={config.startDate}
              onChange={(e) => {
                const nextBase = { ...config, startDate: e.target.value };
                persist({
                  ...nextBase,
                  tasks: buildGeneratedTasks(base, profile.shortLabel, nextBase),
                });
              }}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </label>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Target NCLEX Date
            <input
              type="date"
              value={config.examDate}
              onChange={(e) => {
                const nextBase = { ...config, examDate: e.target.value };
                persist({
                  ...nextBase,
                  tasks: buildGeneratedTasks(base, profile.shortLabel, nextBase),
                });
              }}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </label>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Daily Study Target (minutes)
            <select
              value={config.dailyMinutes}
              onChange={(e) => {
                const nextBase = { ...config, dailyMinutes: Number(e.target.value) };
                persist({
                  ...nextBase,
                  tasks: buildGeneratedTasks(base, profile.shortLabel, nextBase),
                });
              }}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              {[30, 45, 60, 90, 120].map((m) => (
                <option key={m} value={m}>
                  {m} minutes / day
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Active Study Days (unselected days are Rest Days)
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {DAY_LABELS.map((label, dow) => {
              const active = config.studyDays.includes(dow);
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => toggleDay(dow)}
                  aria-pressed={active}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    active
                      ? "bg-[#0A6265] text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-4">
          <ProgressBar value={stats.pct} size="sm" />
        </div>
      </section>

      {/* Daily Assignments */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#193B42] dark:text-white">
          Upcoming Daily Assignments
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {upcomingDays.map(([dateKey, dayTasks]) => {
            const isToday = dateKey === todayKey;
            const isPast = dateKey < todayKey;
            return (
              <div
                key={dateKey}
                className={`rounded-2xl border p-4 shadow-2xs ${
                  isToday
                    ? "border-[#0A6265] bg-[#F1F6F4]/70 dark:border-teal-500 dark:bg-teal-950/20"
                    : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
                  <span className="text-xs font-bold text-[#193B42] dark:text-white">
                    {dateKey} {isToday ? "· Today" : isPast ? "· Past" : ""}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                    <Sparkles className="h-3 w-3 text-[#C58B43]" aria-hidden="true" />
                    {dayTasks.reduce((s, t) => s + t.minutes, 0)} min
                  </span>
                </div>
                <div className="mt-3 space-y-2">
                  {dayTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/60"
                    >
                      <label className="flex flex-1 cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={task.completed}
                          onChange={() => toggleTask(task.id)}
                          className="h-4 w-4 rounded accent-[#0A6265]"
                        />
                        <span
                          className={
                            task.completed
                              ? "line-through text-slate-400"
                              : "font-semibold text-[#193B42] dark:text-slate-100"
                          }
                        >
                          {task.title}
                        </span>
                      </label>
                      <Link
                        href={task.href}
                        className="shrink-0 font-bold text-[#0A6265] hover:underline dark:text-teal-300"
                      >
                        Open
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
