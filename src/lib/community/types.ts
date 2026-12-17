import type { NclexPathwayId } from "@/lib/frontend-data/types";

export type CommunityCategory =
  | "Clinical Judgment"
  | "Pharmacology"
  | "Exam Strategy"
  | "Study Groups"
  | "Case Discussions";

export type CommunitySort = "latest" | "top" | "discussed";

export interface CommunityReply {
  id: string;
  postId: string;
  parentReplyId?: string | null;
  pathway: NclexPathwayId;
  authorId: string;
  authorName: string;
  body: string;
  upvotes: number;
  createdAt: string;
  syncStatus: "persisted" | "local-only" | "pending-sync";
}

export interface CommunityPost {
  id: string;
  pathway: NclexPathwayId;
  category: CommunityCategory;
  authorId: string;
  authorName: string;
  title: string;
  body: string;
  upvotes: number;
  downvotes: number;
  userVote?: "up" | "down" | null;
  pinned?: boolean;
  starred?: boolean;
  replyCount: number;
  replies: CommunityReply[];
  createdAt: string;
  updatedAt?: string;
  syncStatus: "persisted" | "local-only" | "pending-sync";
}

export interface CommunityReportInput {
  postId: string;
  pathway: NclexPathwayId;
  reason: string;
  reporterId: string;
}

export interface CommunityAllowanceState {
  limit: number;
  used: number;
  remaining: number;
  enforcementMode: "local-preview" | "backend-authoritative";
  sharedAcrossPathways: true;
}

export interface CommunityPendingOperation {
  id: string;
  type: "create_post" | "create_reply" | "vote";
  pathway: NclexPathwayId;
  payload: Record<string, unknown>;
  createdAt: string;
}
