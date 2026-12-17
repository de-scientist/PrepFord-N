import type { NclexPathwayId } from "@/lib/frontend-data/types";

export type SupportMessageStatus = "sending" | "sent" | "failed";

export interface SupportAttachment {
  id: string;
  name: string;
  type: string;
  sizeBytes: number;
}

export interface SupportChatMessage {
  id: string;
  conversationId: string;
  sender: "learner" | "support";
  text: string;
  attachments?: SupportAttachment[];
  createdAt: string;
  status: SupportMessageStatus;
  backendPersisted: boolean;
}

export interface SupportConversation {
  id: string;
  accountId: string;
  pathway: NclexPathwayId;
  title: string;
  status: "Open" | "Responded" | "Resolved";
  unread: boolean;
  messages: SupportChatMessage[];
  createdAt: string;
  updatedAt: string;
  source: "backend" | "local-session";
}
