import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";

import { buildGroundedLearningContext } from "../src/lib/ai/contextBuilder";
import { orchestratePrepFordAiMessage } from "../src/lib/ai/orchestrator";
import {
  GeminiAiProvider,
  setPrepFordAiProvider,
} from "../src/lib/ai/geminiProvider";
import { executeApprovedAiAction } from "../src/lib/ai/actionLayer";
import {
  deriveConversationTitle,
  createEmptyConversation,
  appendMessageToConversation,
} from "../src/lib/ai/conversationService";
import { POST as aiChatPost } from "../src/app/api/ai/chat/route";
import { GET as communityGet, POST as communityPost } from "../src/app/api/community/route";
import {
  addCommunityReply,
  createCommunityPost,
  deleteOwnedCommunityPost,
  editOwnedCommunityPost,
  getCommunityAllowance,
  listCommunityPosts,
  SHARED_FREE_INTERACTION_LIMIT,
  submitCommunityReport,
  voteCommunityPost,
} from "../src/lib/community/service";
import {
  appendIssueSuggestion,
  mapBackendSupportItem,
  validateSupportAttachment,
} from "../src/lib/support/service";

// Minimal localStorage polyfill for Node test runner
function installMockLocalStorage() {
  const store = new Map<string, string>();
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
      clear: () => store.clear(),
    },
  };
  (globalThis as unknown as { window?: unknown }).window = mockWindow;
  return () => {
    delete (globalThis as unknown as { window?: unknown }).window;
  };
}

test("AI-01: GeminiAiProvider never exposes GEMINI_API_KEY in client components or next.config.ts", () => {
  const nextCfg = fs.readFileSync(path.join(process.cwd(), "next.config.ts"), "utf8");
  assert.equal(nextCfg.includes("GEMINI_API_KEY"), false);
  assert.equal(nextCfg.includes("NEXT_PUBLIC_GEMINI_API_KEY"), false);

  const drawer = fs.readFileSync(
    path.join(process.cwd(), "src/components/ai/PrepFordAiDrawer.tsx"),
    "utf8"
  );
  assert.equal(drawer.includes("GEMINI_API_KEY"), false);
});

test("AI-02: GeminiAiProvider fails closed when GEMINI_API_KEY is missing", async () => {
  const prev = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const provider = new GeminiAiProvider();
    await assert.rejects(
      () =>
        provider.generateContent({
          systemInstruction: "Test",
          contents: [{ role: "user", parts: [{ text: "Hello" }] }],
        }),
      (err: unknown) =>
        err instanceof Error &&
        (err as { code?: string }).code === "CONFIG_MISSING"
    );
  } finally {
    if (prev !== undefined) process.env.GEMINI_API_KEY = prev;
  }
});

test("AI-03: buildGroundedLearningContext enforces assessment integrity and pathway isolation", () => {
  const restricted = buildGroundedLearningContext("NCLEX_RN", {
    route: "/dashboards/nclex-rn/vista/assessment/standalone",
    pageType: "assessment",
    pathway: "NCLEX_PN", // mismatched client pathway must be ignored
    assessment: {
      mode: "standalone",
      deliveryMode: "assessment",
      submitted: false,
      questionStem: "Which intervention is priority?",
      rationale: "SECRET_RATIONALE_DO_NOT_LEAK",
      isCorrect: true,
    },
  });

  assert.equal(restricted.pathway, "NCLEX_RN");
  assert.equal(restricted.assessmentIntegrityRestricted, true);
  assert.equal(restricted.sanitizedPageContext?.assessment?.rationale, undefined);
  assert.equal(restricted.sanitizedPageContext?.assessment?.isCorrect, undefined);
  assert.equal(restricted.summaryText.includes("SECRET_RATIONALE_DO_NOT_LEAK"), false);

  const tutorAllowed = buildGroundedLearningContext("NCLEX_PN", {
    route: "/dashboards/nclex-pn/vista/assessment/standalone",
    pageType: "assessment",
    pathway: "NCLEX_PN",
    assessment: {
      mode: "standalone",
      deliveryMode: "tutor",
      submitted: false,
      questionStem: "PN priority question",
      rationale: "Tutor rationale visible",
    },
  });

  assert.equal(tutorAllowed.assessmentIntegrityRestricted, false);
  assert.equal(
    tutorAllowed.sanitizedPageContext?.assessment?.rationale,
    "Tutor rationale visible"
  );
});

test("AI-04: orchestratePrepFordAiMessage extracts valid proposedAction and ignores invalid types", async () => {
  const res = await orchestratePrepFordAiMessage({
    message: "Make me a study plan",
    pathway: "NCLEX_RN",
    provider: {
      providerName: "mock",
      async generateContent() {
        return {
          model: "mock-gemini",
          text: [
            "Here is a suggested 3-day plan.",
            "```prepford-action",
            JSON.stringify({
              type: "create_study_plan",
              title: "3-Day Pharmacology Focus",
              summary: "60 minutes daily on cardiac & renal meds",
              payload: { title: "3-Day Pharmacology Focus", dailyTargetMinutes: 60 },
            }),
            "```",
          ].join("\n"),
        };
      },
    },
  });

  assert.equal(res.reply, "Here is a suggested 3-day plan.");
  assert.equal(res.proposedAction?.type, "create_study_plan");
  assert.equal(res.proposedAction?.status, "pending");
  assert.equal(res.proposedAction?.pathway, "NCLEX_RN");
});

test("AI-05: executeApprovedAiAction requires explicit approval, enforces pathway, and prevents duplicates", async () => {
  const cleanup = installMockLocalStorage();
  try {
    const executedIds = new Set<string>();
    const action = {
      id: "act_test_1",
      type: "create_study_plan" as const,
      title: "RN Cardiac Plan",
      summary: "Focus on telemetry",
      pathway: "NCLEX_RN" as const,
      payload: { title: "RN Cardiac Plan", dailyTargetMinutes: 45 },
      status: "pending" as const,
    };

    // Unapproved
    const unapproved = await executeApprovedAiAction({
      action,
      accountId: "user_1",
      activePathway: "NCLEX_RN",
      explicitlyApproved: false,
      executedActionIds: executedIds,
    });
    assert.equal(unapproved.ok, false);

    // Cross-pathway
    const crossPathway = await executeApprovedAiAction({
      action,
      accountId: "user_1",
      activePathway: "NCLEX_PN",
      explicitlyApproved: true,
      executedActionIds: executedIds,
    });
    assert.equal(crossPathway.ok, false);

    // Approved execution
    const okRes = await executeApprovedAiAction({
      action,
      accountId: "user_1",
      activePathway: "NCLEX_RN",
      explicitlyApproved: true,
      executedActionIds: executedIds,
    });
    assert.equal(okRes.ok, true);
    assert.equal(okRes.status, "executed");

    // Duplicate prevention
    const dupRes = await executeApprovedAiAction({
      action,
      accountId: "user_1",
      activePathway: "NCLEX_RN",
      explicitlyApproved: true,
      executedActionIds: executedIds,
    });
    assert.equal(dupRes.ok, false);
  } finally {
    cleanup();
  }
});

test("AI-06: Conversation service isolates titles and messages", () => {
  const conv = createEmptyConversation("acct_1", "NCLEX_RN");
  const updated = appendMessageToConversation(conv, {
    id: "m1",
    role: "user",
    content: "How do I prioritize airway vs breathing in NCLEX-RN?",
    createdAt: new Date().toISOString(),
  });
  assert.equal(
    updated.title,
    deriveConversationTitle("How do I prioritize airway vs breathing in NCLEX-RN?")
  );
  assert.equal(updated.messages.length, 1);
});

test("AI-07: /api/ai/chat validates input and returns mocked Gemini response", async () => {
  setPrepFordAiProvider({
    providerName: "mock-gemini",
    async generateContent() {
      return { text: "Mocked NCLEX-RN guidance.", model: "gemini-2.5-flash" };
    },
  });

  const badReq = new NextRequest("http://localhost/api/ai/chat", {
    method: "POST",
    body: JSON.stringify({ message: "", pathway: "NCLEX_RN" }),
  });
  const badRes = await aiChatPost(badReq);
  assert.equal(badRes.status, 400);

  const okReq = new NextRequest("http://localhost/api/ai/chat", {
    method: "POST",
    body: JSON.stringify({ message: "Explain ABGs", pathway: "NCLEX_RN" }),
  });
  const okRes = await aiChatPost(okReq);
  assert.equal(okRes.status, 200);
  const json = (await okRes.json()) as { success: boolean; reply: string };
  assert.equal(json.success, true);
  assert.equal(json.reply, "Mocked NCLEX-RN guidance.");
});

test("COMM-01: RN and PN communities are isolated and share 10-interaction allowance (reports excluded)", () => {
  const cleanup = installMockLocalStorage();
  try {
    const accountId = "learner_shared_1";

    // Create 6 posts in RN
    for (let i = 0; i < 6; i += 1) {
      const res = createCommunityPost({
        pathway: "NCLEX_RN",
        category: "Clinical Judgment",
        authorId: accountId,
        authorName: "RN Learner",
        title: `RN Topic ${i + 1}`,
        body: "Detailed clinical question body for RN.",
      });
      assert.equal(res.ok, true);
    }

    assert.equal(getCommunityAllowance(accountId).remaining, 4);

    // Report does NOT consume allowance
    const rnPosts = listCommunityPosts("NCLEX_RN");
    assert.equal(rnPosts.length, 6);
    assert.equal(listCommunityPosts("NCLEX_PN").length, 0);

    const reportRes = submitCommunityReport({
      postId: rnPosts[0].id,
      pathway: "NCLEX_RN",
      reason: "Off-topic content",
      reporterId: accountId,
    });
    assert.equal(reportRes.ok, true);
    assert.equal(reportRes.allowance.remaining, 4);

    // Failed post (too short) does NOT consume allowance
    const failedPost = createCommunityPost({
      pathway: "NCLEX_RN",
      category: "Pharmacology",
      authorId: accountId,
      authorName: "RN Learner",
      title: "Hi",
      body: "Short",
    });
    assert.equal(failedPost.ok, false);
    assert.equal(failedPost.allowance.remaining, 4);

    // Use remaining 4 interactions in PN (1 post + 2 replies + 1 vote = 4)
    const pnPost = createCommunityPost({
      pathway: "NCLEX_PN",
      category: "Pharmacology",
      authorId: accountId,
      authorName: "PN Learner",
      title: "PN Digoxin Levels",
      body: "When should we hold digoxin in PN care?",
    });
    assert.equal(pnPost.ok, true);
    assert.equal(pnPost.allowance.remaining, 3);

    const rep1 = addCommunityReply({
      pathway: "NCLEX_PN",
      postId: pnPost.post!.id,
      authorId: accountId,
      authorName: "PN Learner",
      body: "Check apical pulse for 60 seconds.",
    });
    assert.equal(rep1.ok, true);

    const rep2 = addCommunityReply({
      pathway: "NCLEX_PN",
      postId: pnPost.post!.id,
      authorId: accountId,
      authorName: "PN Learner",
      body: "Monitor potassium levels as well.",
    });
    assert.equal(rep2.ok, true);

    // Downvote consumes 10th interaction
    const voteRes = voteCommunityPost({
      pathway: "NCLEX_PN",
      postId: pnPost.post!.id,
      actorId: accountId,
      direction: "down",
    });
    assert.equal(voteRes.ok, true);
    assert.equal(voteRes.allowance.used, SHARED_FREE_INTERACTION_LIMIT);
    assert.equal(voteRes.allowance.remaining, 0);

    // 11th interaction blocked across both pathways
    const blocked = createCommunityPost({
      pathway: "NCLEX_RN",
      category: "Exam Strategy",
      authorId: accountId,
      authorName: "RN Learner",
      title: "11th post attempt",
      body: "Should be blocked by shared 10-interaction limit.",
    });
    assert.equal(blocked.ok, false);

    // Ownership checks for edit & delete
    const nonOwnerEdit = editOwnedCommunityPost({
      pathway: "NCLEX_RN",
      postId: rnPosts[0].id,
      actorId: "other_user",
      title: "Hijacked",
      body: "Hijacked body",
    });
    assert.equal(nonOwnerEdit.ok, false);

    const ownerDelete = deleteOwnedCommunityPost({
      pathway: "NCLEX_RN",
      postId: rnPosts[0].id,
      actorId: accountId,
    });
    assert.equal(ownerDelete.ok, true);
  } finally {
    cleanup();
  }
});

test("COMM-02: /api/community enforces pathway validation and reports missing backend contract honestly", async () => {
  const getReq = new NextRequest("http://localhost/api/community?pathway=NCLEX_RN");
  const getRes = await communityGet(getReq);
  assert.equal(getRes.status, 200);
  const body = (await getRes.json()) as {
    backendPersistenceSupported: boolean;
    sharedFreeInteractionLimit: number;
  };
  assert.equal(body.backendPersistenceSupported, false);
  assert.equal(body.sharedFreeInteractionLimit, 10);

  const postReq = new NextRequest("http://localhost/api/community", {
    method: "POST",
    body: JSON.stringify({ pathway: "NCLEX_PN", title: "Test" }),
  });
  const postRes = await communityPost(postReq);
  assert.equal(postRes.status, 401);
});

test("SUP-01: Issue suggestions append without overwriting draft or duplicating", () => {
  const draft = "My exam froze on question 12.";
  const s1 = "I encountered a technical issue during an assessment.";
  const afterFirst = appendIssueSuggestion(draft, s1);
  assert.equal(afterFirst, `${draft}\n${s1}`);

  // Clicking again does not duplicate
  const afterDup = appendIssueSuggestion(afterFirst, s1);
  assert.equal(afterDup, afterFirst);
});

test("SUP-02: Attachment validation and legacy SupportMessageItem mapping", () => {
  const okFile = validateSupportAttachment({
    name: "screenshot.png",
    type: "image/png",
    size: 1024 * 200,
  });
  assert.equal(okFile.valid, true);

  const badType = validateSupportAttachment({
    name: "script.exe",
    type: "application/x-msdownload",
    size: 1024,
  });
  assert.equal(badType.valid, false);

  const tooBig = validateSupportAttachment({
    name: "huge.pdf",
    type: "application/pdf",
    size: 6 * 1024 * 1024,
  });
  assert.equal(tooBig.valid, false);

  const conv = mapBackendSupportItem(
    {
      id: 1,
      guidId: "guid-123",
      category: "Billing",
      priority: "Normal",
      status: "Responded",
      title: "Subscription help",
      message: "Please check my renewal",
      isRead: true,
      clientReadStatus: "Read",
      target: "support",
      response: "We checked your account.",
      respondedAt: "2026-12-17T08:00:00Z",
      createdAt: "2026-12-17T07:00:00Z",
    },
    "acct_1",
    "NCLEX_RN"
  );
  assert.equal(conv.messages.length, 2);
  assert.equal(conv.messages[0].sender, "learner");
  assert.equal(conv.messages[1].sender, "support");
  assert.equal(conv.source, "backend");
});
