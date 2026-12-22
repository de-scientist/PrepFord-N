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

  const allRows: Record<string, unknown>[] = [];
  const seenIds = new Set<string>();
  const maxPages = 20;

  for (let page = 1; page <= maxPages; page++) {
    const url = `/api/nexus/strata/assessment/exam?fetchtype=distinct&identifier=${encodeURIComponent(
      pathway
    )}&dynamicPage=${page}&dynamicPerPage=100`;

    let res: Response;
    try {
      res = await fetch(url, {
        method: "GET",
        headers,
        credentials: "include",
        cache: "no-store",
      });
      if (res.status >= 500) {
        await new Promise((r) => setTimeout(r, 250));
        res = await fetch(url, {
          method: "GET",
          headers,
          credentials: "include",
          cache: "no-store",
        });
      }
    } catch {
      await new Promise((r) => setTimeout(r, 250));
      res = await fetch(url, {
        method: "GET",
        headers,
        credentials: "include",
        cache: "no-store",
      });
    }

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
                Array.isArray((json.data as Record<string, unknown>).items)
              ? ((json.data as Record<string, unknown>).items as Record<string, unknown>[])
              : json?.data &&
                  typeof json.data === "object" &&
                  Array.isArray((json.data as Record<string, unknown>).exams)
                ? ((json.data as Record<string, unknown>).exams as Record<string, unknown>[])
                : [];

    for (const row of rawList) {
      if (!row || typeof row !== "object") continue;
      const label = `${String(row.title ?? "")} ${String(row.name ?? "")} ${String(row.segment ?? "")}`.toUpperCase();
      if (pathway === "NCLEX_RN" && /\bNCLEX[\s_-]*PN\b/.test(label)) continue;
      if (pathway === "NCLEX_PN" && /\bNCLEX[\s_-]*RN\b/.test(label)) continue;
      const key = String(row.guidId ?? row.id ?? `idx-${allRows.length}`);
      if (!seenIds.has(key)) {
        seenIds.add(key);
        allRows.push(row);
      }
    }

    const dataObj =
      json?.data && typeof json.data === "object" ? (json.data as Record<string, unknown>) : json;
    const totalPages = Number(
      dataObj?.skewTotalPages ??
        dataObj?.totalPages ??
        (dataObj?.pagination && typeof dataObj.pagination === "object"
          ? (dataObj.pagination as Record<string, unknown>).totalPages
          : 1) ??
        1
    );
    if (!Number.isFinite(totalPages) || page >= totalPages || rawList.length === 0) {
      break;
    }
  }

  return allRows.map((row, idx) => ({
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
