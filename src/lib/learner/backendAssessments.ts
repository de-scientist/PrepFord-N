import { renderSystemSessionHeaders } from "@/lib/services/partial/helper/systemSessionHeaders";
import type { NclexPathwayId } from "@/lib/frontend-data/types";

export interface BackendExamSummary {
  id: number | string;
  guidId: string;
  title: string;
  description: string;
  accessType: string;
  durationMinutes: number | null;
  questionsCount: number | null;
  type: string;
}

export async function fetchBackendPathwayExams(
  pathway: NclexPathwayId
): Promise<BackendExamSummary[]> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(typeof window !== "undefined"
      ? (renderSystemSessionHeaders() as Record<string, string>)
      : {}),
  };

  const res = await fetch(
    `/api/nexus/strata/assessment/exam?fetchtype=absolute&pathway=${encodeURIComponent(
      pathway
    )}`,
    {
      method: "GET",
      headers,
      credentials: "include",
      cache: "no-store",
    }
  );

  if (res.status === 401 || res.status === 403) {
    throw new Error("Sign in with an active learner session to access live assessments.");
  }

  if (!res.ok) {
    throw new Error(`Live assessment service returned HTTP ${res.status}.`);
  }

  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  const rawList: Record<string, unknown>[] = Array.isArray(json)
    ? json
    : Array.isArray(json?.exams)
      ? (json.exams as Record<string, unknown>[])
      : Array.isArray(json?.items)
        ? (json.items as Record<string, unknown>[])
        : Array.isArray(json?.data)
          ? (json.data as Record<string, unknown>[])
          : json?.data &&
              typeof json.data === "object" &&
              Array.isArray((json.data as Record<string, unknown>).exams)
            ? ((json.data as Record<string, unknown>).exams as Record<string, unknown>[])
            : [];

  return rawList
    .filter((row) => Boolean(row) && typeof row === "object")
    .map((row, idx) => ({
      id: (row.id as number | string | undefined) ?? idx + 1,
      guidId: String(row.guidId ?? row.id ?? `exam-${idx}`),
      title: String(row.title ?? row.name ?? "Practice Examination"),
      description: String(row.description ?? ""),
      accessType: String(row.accessType ?? "Free"),
      durationMinutes:
        typeof row.duration === "number" ? row.duration : null,
      questionsCount:
        typeof row.questionsCount === "number"
          ? row.questionsCount
          : typeof row.totalQuestions === "number"
            ? row.totalQuestions
            : null,
      type: String(row.type ?? row.mode ?? "Exam"),
    }));
}
