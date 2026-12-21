import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { fetchBackendPathwayExams } from "@/lib/learner/backendAssessments";
import { LiveBackendProvider } from "@/lib/frontend-data/liveBackendProvider";
import { GET as getExams } from "@/app/api/nexus/strata/assessment/exam/route";
import { GET as getSubjects } from "@/app/api/nexus/strata/learning/subject/route";
import { GET as getCourses } from "@/app/api/nexus/strata/learning/course/route";
import { GET as getResults } from "@/app/api/nexus/strata/assessment/result/route";
import { POST as postUpserts } from "@/app/api/nexus/strata/assessment/exam/upserts/route";
import {
  stripAnswerKeysFromExamSession,
  validateUpsertPayloadIntegrity,
} from "@/lib/security/assessmentIntegrity";

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

test("N4.1 (1-5): fetchBackendPathwayExams uses dynamicPage/dynamicPerPage, reads skewTotalPages, and deduplicates RN & PN exams", async () => {
  const calls: string[] = [];
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    calls.push(url);
    const pageMatch = url.match(/dynamicPage=(\d+)/);
    const page = pageMatch ? Number(pageMatch[1]) : 1;

    if (url.includes("identifier=NCLEX_RN")) {
      const items =
        page === 1
          ? [
              { id: 1, guidId: "rn-1", title: "RN Exam 1", accessType: "Free", duration: 60, questionsCount: 75 },
              { id: 2, guidId: "rn-2", title: "RN Exam 2", accessType: "Restricted", duration: 90, questionsCount: 85 },
            ]
          : [
              { id: 2, guidId: "rn-2", title: "RN Exam 2 (dup)", accessType: "Restricted", duration: 90, questionsCount: 85 },
              { id: 3, guidId: "rn-3", title: "RN Exam 3", accessType: "Free", duration: 45, questionsCount: 50 },
            ];
      return new Response(
        JSON.stringify({ data: { items, skewTotal: 3, skewTotalPages: 2, skewPage: page } }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    if (url.includes("identifier=NCLEX_PN")) {
      const items =
        page === 1
          ? [{ id: 10, guidId: "pn-1", title: "PN Exam 1", accessType: "Free", duration: 60, questionsCount: 75 }]
          : [{ id: 11, guidId: "pn-2", title: "PN Exam 2", accessType: "Restricted", duration: 90, questionsCount: 85 }];
      return new Response(
        JSON.stringify({ data: { items, skewTotal: 2, skewTotalPages: 2, skewPage: page } }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({}), { status: 404 });
  }) as typeof fetch;

  try {
    const rnExams = await fetchBackendPathwayExams("NCLEX_RN");
    assert.equal(rnExams.length, 3, "Must paginate all skewTotalPages and deduplicate by guidId");
    assert.deepEqual(
      rnExams.map((e) => e.guidId),
      ["rn-1", "rn-2", "rn-3"]
    );

    const pnExams = await fetchBackendPathwayExams("NCLEX_PN");
    assert.equal(pnExams.length, 2);
    assert.ok(
      calls.every((u) => u.includes("dynamicPage=") && u.includes("dynamicPerPage=100")),
      "Must send dynamicPage and dynamicPerPage query params"
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("N4.1 (6-7): LiveBackendProvider.listSubjects and listCourses paginate with dynamicPage/skewTotalPages and retry once on transient 5xx", async () => {
  const originalFetch = globalThis.fetch;
  let subjectAttempts = 0;

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/api/nexus/strata/learning/subject")) {
      subjectAttempts++;
      if (subjectAttempts === 1) {
        return new Response(JSON.stringify({ error: "Transient 500" }), { status: 500 });
      }
      return new Response(
        JSON.stringify({
          data: {
            items: [{ id: 110, guidId: "subj-rn-1", name: "Safe & Effective Care", questionsCount: 25 }],
            skewTotal: 1,
            skewTotalPages: 1,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    if (url.includes("/api/nexus/strata/learning/course")) {
      const pageMatch = url.match(/dynamicPage=(\d+)/);
      const page = pageMatch ? Number(pageMatch[1]) : 1;
      const items =
        page === 1
          ? [{ id: 30, guidId: "course-1", name: "Client Needs" }]
          : [{ id: 31, guidId: "course-2", name: "NCLEX RN- Readiness Assessment Tests" }];
      return new Response(
        JSON.stringify({ data: { items, skewTotal: 2, skewTotalPages: 2 } }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    return new Response(JSON.stringify({}), { status: 404 });
  }) as typeof fetch;

  try {
    const provider = new LiveBackendProvider();
    const subjects = await provider.listSubjects("NCLEX_RN");
    assert.equal(subjectAttempts, 2, "Must retry once on transient 500");
    assert.equal(subjects.length, 1);
    assert.equal(subjects[0]?.title, "Safe & Effective Care");

    const courses = await provider.listCourses("NCLEX_RN");
    assert.equal(courses.length, 2, "Must paginate courses across skewTotalPages");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("N4.1 (8-10): BFF distinct routes enforce strict pathway isolation and fail closed on missing/cross-pathway GUIDs", async () => {
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/exams/list/distinct")) {
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            items: [
              { id: 1, guidId: "pn-ok", assessmentGuidId: "c517e71d-f2d6-43ad-b495-9449aa2ed163", title: "PN Valid" },
              { id: 2, guidId: "rn-leak", assessmentGuidId: "1068be22-8f41-444e-b794-d504752a1018", title: "RN Leak" },
              { id: 3, guidId: "no-guid", title: "Missing Assessment GUID" },
            ],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    if (url.includes("/subjects/list/distinct")) {
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            items: [
              { id: 110, guidId: "rn-subj-ok", courseGuidId: "7efd419d-8d87-4bd3-b765-08b8acbaa65c", name: "RN Valid" },
              { id: 188, guidId: "pn-subj-leak", courseGuidId: "6be437ca-8cc9-4908-bb67-bbe3392a793d", name: "PN Leak" },
              { id: 999, guidId: "no-course-guid", name: "Missing Course GUID" },
            ],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    if (url.includes("/courses/list/distinct")) {
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            items: [
              { id: 40, guidId: "pn-course", programGuidId: "f003919e-7865-4219-9948-559bc1b82d53", name: "PN Course" },
              { id: 30, guidId: "rn-course", programGuidId: "712cb755-999e-4e87-a6a9-b1cdcf67cda2", name: "RN Course Leak" },
            ],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    return new Response(JSON.stringify({}), { status: 404 });
  }) as typeof fetch;

  try {
    const pnExamRes = await getExams(
      new NextRequest("http://localhost:3000/api/nexus/strata/assessment/exam?fetchtype=distinct&identifier=NCLEX_PN")
    );
    assert.equal(pnExamRes.status, 200);
    const pnExamJson = (await pnExamRes.json()) as { data: { items: Array<{ guidId: string }> } };
    assert.deepEqual(pnExamJson.data.items.map((i) => i.guidId), ["pn-ok"]);

    const rnSubjRes = await getSubjects(
      new NextRequest("http://localhost:3000/api/nexus/strata/learning/subject?fetchtype=distinct&identifier=NCLEX_RN")
    );
    assert.equal(rnSubjRes.status, 200);
    const rnSubjJson = (await rnSubjRes.json()) as { data: { items: Array<{ guidId: string }> } };
    assert.deepEqual(rnSubjJson.data.items.map((i) => i.guidId), ["rn-subj-ok"]);

    const pnCourseRes = await getCourses(
      new NextRequest("http://localhost:3000/api/nexus/strata/learning/course?fetchtype=distinct&identifier=NCLEX_PN")
    );
    assert.equal(pnCourseRes.status, 200);
    const pnCourseJson = (await pnCourseRes.json()) as { data: { items: Array<{ guidId: string }> } };
    assert.deepEqual(pnCourseJson.data.items.map((i) => i.guidId), ["pn-course"]);

    const invalidRes = await getExams(
      new NextRequest("http://localhost:3000/api/nexus/strata/assessment/exam?fetchtype=distinct&identifier=ATI_TEAS")
    );
    assert.equal(invalidRes.status, 400);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("N4.1 (11-15): Authentication boundaries, Exam Mode answer/rationale protection, and upsert scoring integrity", async () => {
  const unauthLive = await getExams(
    new NextRequest("http://localhost:3000/api/nexus/strata/assessment/exam?fetchtype=live")
  );
  assert.equal(unauthLive.status, 401);

  const unauthResult = await getResults(
    new NextRequest("http://localhost:3000/api/nexus/strata/assessment/result?fetchtype=absolute&pathway=NCLEX_PN")
  );
  assert.equal(unauthResult.status, 401);

  const unauthUpsert = await postUpserts(
    new NextRequest("http://localhost:3000/api/nexus/strata/assessment/exam/upserts", {
      method: "POST",
      body: JSON.stringify({ actionGroup: "ExamAnswers" }),
    })
  );
  assert.equal(unauthUpsert.status, 401);

  const stripped = stripAnswerKeysFromExamSession(
    {
      exam: { title: "PN Exam", totalScore: 100, correctCount: 10 },
      sections: [
        {
          questions: [
            {
              id: 1,
              stem: "Select priority action",
              rationale: "Secret rationale",
              isCorrect: true,
              options: [{ id: 1, text: "A", isCorrect: true, explanation: "Secret" }],
            },
          ],
        },
      ],
    },
    { mode: "Exam", requireServerTutorClaim: true }
  ) as {
    exam: Record<string, unknown>;
    sections: Array<{ questions: Array<Record<string, unknown>> }>;
  };

  assert.equal("totalScore" in stripped.exam, false);
  const q = stripped.sections[0].questions[0];
  assert.equal("rationale" in q, false);
  assert.equal("isCorrect" in q, false);
  const opt = (q.options as Array<Record<string, unknown>>)[0];
  assert.equal("isCorrect" in opt, false);
  assert.equal("explanation" in opt, false);

  const tampered = validateUpsertPayloadIntegrity(
    { actionGroup: "ExamAnswers", submissionType: "ActionSingleChoice", isCorrect: true, score: 100 },
    "ExamAnswers"
  );
  assert.equal(tampered.valid, false);
});

test("N4.1 (16-20): BackendAssessmentCatalog supports search and access filtering; theme tokens & dark-mode footer sync intact", () => {
  const catalogSrc = readSrc("src/components/assessments/BackendAssessmentCatalog.tsx");
  assert.ok(catalogSrc.includes("searchQuery"), "BackendAssessmentCatalog must support search filtering");
  assert.ok(catalogSrc.includes("accessFilter"), "BackendAssessmentCatalog must support access filtering");
  assert.ok(catalogSrc.includes("#0A6265"), "BackendAssessmentCatalog must preserve PrepFord palette");

  const panelThemeSrc = readSrc("src/lib/contexts/panel/layout/theme/PanelThemeContext.tsx");
  assert.ok(
    panelThemeSrc.includes('footer: "system"'),
    "PanelThemeContext must default footer and panel surfaces to system so global dark mode updates --footer-bg"
  );

  for (const footerPath of [
    "src/app/dashboards/nclex-rn/includes/footer/Footer.tsx",
    "src/app/dashboards/nclex-pn/includes/footer/Footer.tsx",
  ]) {
    const footerSrc = readSrc(footerPath);
    assert.ok(
      footerSrc.includes("md:pr-36") && footerSrc.includes("pb-20"),
      `${footerPath} must reserve right/bottom clearance for FloatingSupportWidget`
    );
  }
});
