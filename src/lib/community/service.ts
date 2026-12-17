import type { NclexPathwayId } from "@/lib/frontend-data/types";
import type {
  CommunityAllowanceState,
  CommunityCategory,
  CommunityPendingOperation,
  CommunityPost,
  CommunityReply,
  CommunityReportInput,
  CommunitySort,
} from "./types";

export const SHARED_FREE_INTERACTION_LIMIT = 10;

const POSTS_KEY_PREFIX = "prepford_community_posts_v1";
const ALLOWANCE_KEY_PREFIX = "prepford_community_allowance_v1";
const QUEUE_KEY_PREFIX = "prepford_community_queue_v1";
const REPORTS_KEY_PREFIX = "prepford_community_reports_v1";

function postsKey(pathway: NclexPathwayId): string {
  return `${POSTS_KEY_PREFIX}:${pathway}`;
}

function allowanceKey(accountId: string): string {
  // Shared across NCLEX_RN and NCLEX_PN per learner account
  return `${ALLOWANCE_KEY_PREFIX}:${accountId.trim() || "anonymous"}`;
}

function queueKey(accountId: string, pathway: NclexPathwayId): string {
  return `${QUEUE_KEY_PREFIX}:${accountId.trim() || "anonymous"}:${pathway}`;
}

export function getCommunityAllowance(accountId: string): CommunityAllowanceState {
  let used = 0;
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(allowanceKey(accountId));
      if (raw) {
        const parsed = JSON.parse(raw) as { used?: number };
        if (typeof parsed.used === "number" && parsed.used >= 0) {
          used = Math.min(parsed.used, SHARED_FREE_INTERACTION_LIMIT);
        }
      }
    } catch {
      // Ignore storage error
    }
  }
  return {
    limit: SHARED_FREE_INTERACTION_LIMIT,
    used,
    remaining: Math.max(0, SHARED_FREE_INTERACTION_LIMIT - used),
    enforcementMode: "local-preview",
    sharedAcrossPathways: true,
  };
}

export function consumeCommunityAllowance(
  accountId: string,
  options: { isReport?: boolean; succeeded?: boolean }
): CommunityAllowanceState {
  const current = getCommunityAllowance(accountId);
  // Reports and failed requests NEVER consume allowance
  if (options.isReport || !options.succeeded) {
    return current;
  }
  const nextUsed = Math.min(SHARED_FREE_INTERACTION_LIMIT, current.used + 1);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(allowanceKey(accountId), JSON.stringify({ used: nextUsed }));
    } catch {
      // Ignore
    }
  }
  return {
    ...current,
    used: nextUsed,
    remaining: Math.max(0, SHARED_FREE_INTERACTION_LIMIT - nextUsed),
  };
}

export function listCommunityPosts(
  pathway: NclexPathwayId,
  filters?: {
    category?: CommunityCategory | "All";
    search?: string;
    sort?: CommunitySort;
    starredOnly?: boolean;
  }
): CommunityPost[] {
  if (typeof window === "undefined") return [];
  let posts: CommunityPost[] = [];
  try {
    const raw = window.localStorage.getItem(postsKey(pathway));
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        // Strict pathway isolation filter
        posts = parsed.filter(
          (p): p is CommunityPost =>
            Boolean(p) && typeof p === "object" && p.pathway === pathway
        );
      }
    }
  } catch {
    posts = [];
  }

  let filtered = posts;
  if (filters?.category && filters.category !== "All") {
    filtered = filtered.filter((p) => p.category === filters.category);
  }
  if (filters?.starredOnly) {
    filtered = filtered.filter((p) => p.starred);
  }
  if (filters?.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.body.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q)
    );
  }

  const sort = filters?.sort ?? "latest";
  return [...filtered].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    if (sort === "top") return b.upvotes - b.downvotes - (a.upvotes - a.downvotes);
    if (sort === "discussed") return b.replyCount - a.replyCount;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

function saveCommunityPosts(pathway: NclexPathwayId, posts: CommunityPost[]): void {
  if (typeof window === "undefined") return;
  try {
    const isolated = posts.filter((p) => p.pathway === pathway);
    window.localStorage.setItem(postsKey(pathway), JSON.stringify(isolated));
  } catch {
    // Ignore
  }
}

export function createCommunityPost(input: {
  pathway: NclexPathwayId;
  category: CommunityCategory;
  authorId: string;
  authorName: string;
  title: string;
  body: string;
  isOffline?: boolean;
}): { ok: boolean; post?: CommunityPost; error?: string; allowance: CommunityAllowanceState } {
  const allowance = getCommunityAllowance(input.authorId);
  if (allowance.remaining <= 0) {
    return {
      ok: false,
      error: "Free community allowance (10 shared interactions) has been reached.",
      allowance,
    };
  }

  const title = input.title.trim();
  const body = input.body.trim();
  if (title.length < 4 || body.length < 10) {
    return {
      ok: false,
      error: "Title (4+ chars) and post body (10+ chars) are required.",
      allowance,
    };
  }

  const post: CommunityPost = {
    id: `post_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    pathway: input.pathway,
    category: input.category,
    authorId: input.authorId,
    authorName: input.authorName,
    title,
    body,
    upvotes: 1,
    downvotes: 0,
    userVote: "up",
    pinned: false,
    starred: false,
    replyCount: 0,
    replies: [],
    createdAt: new Date().toISOString(),
    syncStatus: input.isOffline ? "pending-sync" : "local-only",
  };

  const existing = listCommunityPosts(input.pathway);
  saveCommunityPosts(input.pathway, [post, ...existing]);

  if (input.isOffline) {
    enqueueCommunityOperation(input.authorId, input.pathway, {
      id: `op_${Date.now()}`,
      type: "create_post",
      pathway: input.pathway,
      payload: { postId: post.id },
      createdAt: post.createdAt,
    });
  }

  const nextAllowance = consumeCommunityAllowance(input.authorId, { succeeded: true });
  return { ok: true, post, allowance: nextAllowance };
}

export function editOwnedCommunityPost(input: {
  pathway: NclexPathwayId;
  postId: string;
  actorId: string;
  title: string;
  body: string;
}): { ok: boolean; error?: string } {
  const posts = listCommunityPosts(input.pathway);
  const target = posts.find((p) => p.id === input.postId);
  if (!target) return { ok: false, error: "Post not found in this pathway." };
  if (target.authorId !== input.actorId) {
    return { ok: false, error: "Forbidden: You can only edit your own posts." };
  }
  const updated = posts.map((p) =>
    p.id === input.postId
      ? {
          ...p,
          title: input.title.trim(),
          body: input.body.trim(),
          updatedAt: new Date().toISOString(),
        }
      : p
  );
  saveCommunityPosts(input.pathway, updated);
  return { ok: true };
}

export function deleteOwnedCommunityPost(input: {
  pathway: NclexPathwayId;
  postId: string;
  actorId: string;
}): { ok: boolean; error?: string } {
  const posts = listCommunityPosts(input.pathway);
  const target = posts.find((p) => p.id === input.postId);
  if (!target) return { ok: false, error: "Post not found in this pathway." };
  if (target.authorId !== input.actorId) {
    return { ok: false, error: "Forbidden: You can only delete your own posts." };
  }
  saveCommunityPosts(
    input.pathway,
    posts.filter((p) => p.id !== input.postId)
  );
  return { ok: true };
}

export function addCommunityReply(input: {
  pathway: NclexPathwayId;
  postId: string;
  parentReplyId?: string | null;
  authorId: string;
  authorName: string;
  body: string;
  isOffline?: boolean;
}): { ok: boolean; reply?: CommunityReply; error?: string; allowance: CommunityAllowanceState } {
  const allowance = getCommunityAllowance(input.authorId);
  if (allowance.remaining <= 0) {
    return {
      ok: false,
      error: "Free community allowance (10 shared interactions) has been reached.",
      allowance,
    };
  }

  const clean = input.body.trim();
  if (clean.length < 3) {
    return { ok: false, error: "Reply must be at least 3 characters.", allowance };
  }

  const posts = listCommunityPosts(input.pathway);
  const target = posts.find((p) => p.id === input.postId);
  if (!target) {
    return { ok: false, error: "Post not found in this pathway.", allowance };
  }

  const reply: CommunityReply = {
    id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    postId: input.postId,
    parentReplyId: input.parentReplyId ?? null,
    pathway: input.pathway,
    authorId: input.authorId,
    authorName: input.authorName,
    body: clean,
    upvotes: 0,
    createdAt: new Date().toISOString(),
    syncStatus: input.isOffline ? "pending-sync" : "local-only",
  };

  const updated = posts.map((p) =>
    p.id === input.postId
      ? {
          ...p,
          replies: [...p.replies, reply],
          replyCount: p.replies.length + 1,
        }
      : p
  );
  saveCommunityPosts(input.pathway, updated);

  const nextAllowance = consumeCommunityAllowance(input.authorId, { succeeded: true });
  return { ok: true, reply, allowance: nextAllowance };
}

export function voteCommunityPost(input: {
  pathway: NclexPathwayId;
  postId: string;
  actorId: string;
  direction: "up" | "down";
}): { ok: boolean; error?: string; allowance: CommunityAllowanceState } {
  const allowance = getCommunityAllowance(input.actorId);
  if (allowance.remaining <= 0) {
    return {
      ok: false,
      error: "Free community allowance (10 shared interactions) has been reached.",
      allowance,
    };
  }

  const posts = listCommunityPosts(input.pathway);
  const target = posts.find((p) => p.id === input.postId);
  if (!target) return { ok: false, error: "Post not found.", allowance };

  // Prevent duplicate identical vote from consuming extra allowance
  if (target.userVote === input.direction) {
    return { ok: true, allowance };
  }

  const updated = posts.map((p) => {
    if (p.id !== input.postId) return p;
    let upvotes = p.upvotes;
    let downvotes = p.downvotes;
    if (p.userVote === "up") upvotes = Math.max(0, upvotes - 1);
    if (p.userVote === "down") downvotes = Math.max(0, downvotes - 1);
    if (input.direction === "up") upvotes += 1;
    if (input.direction === "down") downvotes += 1;
    return { ...p, upvotes, downvotes, userVote: input.direction };
  });

  saveCommunityPosts(input.pathway, updated);
  const nextAllowance = consumeCommunityAllowance(input.actorId, { succeeded: true });
  return { ok: true, allowance: nextAllowance };
}

export function toggleStarCommunityPost(pathway: NclexPathwayId, postId: string): void {
  const posts = listCommunityPosts(pathway);
  saveCommunityPosts(
    pathway,
    posts.map((p) => (p.id === postId ? { ...p, starred: !p.starred } : p))
  );
}

export function submitCommunityReport(input: CommunityReportInput): {
  ok: boolean;
  allowance: CommunityAllowanceState;
} {
  if (typeof window !== "undefined") {
    try {
      const key = `${REPORTS_KEY_PREFIX}:${input.pathway}`;
      const raw = window.localStorage.getItem(key);
      const existing = raw ? (JSON.parse(raw) as unknown[]) : [];
      window.localStorage.setItem(
        key,
        JSON.stringify([
          { ...input, createdAt: new Date().toISOString() },
          ...(Array.isArray(existing) ? existing : []),
        ])
      );
    } catch {
      // Ignore
    }
  }
  // Reports NEVER consume allowance
  const allowance = consumeCommunityAllowance(input.reporterId, {
    isReport: true,
    succeeded: true,
  });
  return { ok: true, allowance };
}

export function enqueueCommunityOperation(
  accountId: string,
  pathway: NclexPathwayId,
  op: CommunityPendingOperation
): void {
  if (typeof window === "undefined") return;
  try {
    const existing = listPendingCommunityOperations(accountId, pathway);
    window.localStorage.setItem(queueKey(accountId, pathway), JSON.stringify([...existing, op]));
  } catch {
    // Ignore
  }
}

export function listPendingCommunityOperations(
  accountId: string,
  pathway: NclexPathwayId
): CommunityPendingOperation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(queueKey(accountId, pathway));
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? (parsed as CommunityPendingOperation[]) : [];
  } catch {
    return [];
  }
}

export function clearPendingCommunityOperations(
  accountId: string,
  pathway: NclexPathwayId
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(queueKey(accountId, pathway));
    const posts = listCommunityPosts(pathway);
    saveCommunityPosts(
      pathway,
      posts.map((p) => (p.syncStatus === "pending-sync" ? { ...p, syncStatus: "local-only" } : p))
    );
  } catch {
    // Ignore
  }
}
