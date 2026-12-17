import type { NclexPathwayId } from "@/lib/frontend-data/types";

export interface StudyPlanItem {
  id: string;
  title: string;
  subject?: string;
  scheduledDate: string;
  durationMinutes: number;
  completed: boolean;
}

export interface StudyPlan {
  id: string;
  accountId: string;
  pathway: NclexPathwayId;
  title: string;
  dailyTargetMinutes: number;
  items: StudyPlanItem[];
  updatedAt: string;
  persistenceMode: "local-session" | "backend";
}

export interface StudyReminder {
  id: string;
  accountId: string;
  pathway: NclexPathwayId;
  title: string;
  dueAt: string;
  createdAt: string;
}

const PLAN_KEY_PREFIX = "prepford_study_plans_v1";
const REMINDER_KEY_PREFIX = "prepford_study_reminders_v1";

function planKey(accountId: string, pathway: NclexPathwayId): string {
  return `${PLAN_KEY_PREFIX}:${accountId.trim() || "anonymous"}:${pathway}`;
}

function reminderKey(accountId: string, pathway: NclexPathwayId): string {
  return `${REMINDER_KEY_PREFIX}:${accountId.trim() || "anonymous"}:${pathway}`;
}

export function listStudyPlans(accountId: string, pathway: NclexPathwayId): StudyPlan[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(planKey(accountId, pathway));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p): p is StudyPlan =>
        Boolean(p) &&
        typeof p === "object" &&
        p.accountId === (accountId.trim() || "anonymous") &&
        p.pathway === pathway
    );
  } catch {
    return [];
  }
}

export function saveStudyPlan(
  accountId: string,
  pathway: NclexPathwayId,
  input: {
    title: string;
    dailyTargetMinutes?: number;
    items?: Omit<StudyPlanItem, "id" | "completed">[];
  }
): StudyPlan {
  const existing = listStudyPlans(accountId, pathway);
  const now = new Date().toISOString();
  const plan: StudyPlan = {
    id: `plan_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    accountId: accountId.trim() || "anonymous",
    pathway,
    title: input.title.trim() || `${pathway === "NCLEX_RN" ? "NCLEX-RN" : "NCLEX-PN"} Study Plan`,
    dailyTargetMinutes:
      typeof input.dailyTargetMinutes === "number" && input.dailyTargetMinutes > 0
        ? Math.min(input.dailyTargetMinutes, 480)
        : 60,
    items: (input.items ?? []).slice(0, 30).map((item, idx) => ({
      id: `item_${Date.now()}_${idx}`,
      title: String(item.title ?? "Study Session").slice(0, 140),
      subject: item.subject ? String(item.subject).slice(0, 80) : undefined,
      scheduledDate: item.scheduledDate || now.slice(0, 10),
      durationMinutes:
        typeof item.durationMinutes === "number" && item.durationMinutes > 0
          ? item.durationMinutes
          : 30,
      completed: false,
    })),
    updatedAt: now,
    persistenceMode: "local-session",
  };

  if (typeof window !== "undefined") {
    window.localStorage.setItem(planKey(accountId, pathway), JSON.stringify([plan, ...existing].slice(0, 15)));
  }
  return plan;
}

export function rescheduleStudyPlanItem(
  accountId: string,
  pathway: NclexPathwayId,
  input: { itemTitle?: string; newDate: string }
): { updated: boolean; planTitle?: string } {
  const plans = listStudyPlans(accountId, pathway);
  if (plans.length === 0) return { updated: false };

  const targetPlan = plans[0];
  let matched = false;
  const updatedItems = targetPlan.items.map((item) => {
    if (
      !matched &&
      (!input.itemTitle ||
        item.title.toLowerCase().includes(input.itemTitle.toLowerCase()))
    ) {
      matched = true;
      return { ...item, scheduledDate: input.newDate };
    }
    return item;
  });

  if (!matched && updatedItems.length > 0) {
    updatedItems[0] = { ...updatedItems[0], scheduledDate: input.newDate };
    matched = true;
  }

  if (matched && typeof window !== "undefined") {
    const nextPlans = [
      { ...targetPlan, items: updatedItems, updatedAt: new Date().toISOString() },
      ...plans.slice(1),
    ];
    window.localStorage.setItem(planKey(accountId, pathway), JSON.stringify(nextPlans));
  }
  return { updated: matched, planTitle: targetPlan.title };
}

export function createStudyReminder(
  accountId: string,
  pathway: NclexPathwayId,
  input: { title: string; dueAt?: string }
): StudyReminder {
  const now = new Date().toISOString();
  const reminder: StudyReminder = {
    id: `rem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    accountId: accountId.trim() || "anonymous",
    pathway,
    title: input.title.trim().slice(0, 160) || "NCLEX Study Reminder",
    dueAt: input.dueAt || new Date(Date.now() + 86_400_000).toISOString(),
    createdAt: now,
  };

  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(reminderKey(accountId, pathway));
      const existing = raw ? (JSON.parse(raw) as StudyReminder[]) : [];
      window.localStorage.setItem(
        reminderKey(accountId, pathway),
        JSON.stringify([reminder, ...(Array.isArray(existing) ? existing : [])].slice(0, 30))
      );
    } catch {
      // Ignore storage errors
    }
  }
  return reminder;
}
