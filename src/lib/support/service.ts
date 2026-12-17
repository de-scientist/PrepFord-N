import type { NclexPathwayId } from "@/lib/frontend-data/types";
import {
  submitSupportIssue,
  type SupportMessageItem,
} from "@/lib/services/auth/supportService";
import type {
  SupportAttachment,
  SupportChatMessage,
  SupportConversation,
} from "./types";

const STORAGE_KEY_PREFIX = "prepford_support_conversations_v1";
const ALLOWED_ATTACHMENT_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
  "text/plain",
]);
const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB

export const SUPPORT_ISSUE_SUGGESTIONS = [
  "I need help accessing my account or verifying my email.",
  "I have feedback on a clinical question or rationale.",
  "I have a question about my subscription or billing.",
  "I encountered a technical issue during an assessment.",
  "I need help with my study progress or pathway setup.",
] as const;

export function appendIssueSuggestion(currentDraft: string, suggestion: string): string {
  const cleanSuggestion = suggestion.trim();
  if (!cleanSuggestion) return currentDraft;
  const trimmedDraft = currentDraft.trim();
  // Prevent duplicate insertion
  if (trimmedDraft.toLowerCase().includes(cleanSuggestion.toLowerCase())) {
    return currentDraft;
  }
  if (!trimmedDraft) return cleanSuggestion;
  return `${currentDraft.replace(/\s+$/, "")}\n${cleanSuggestion}`;
}

export function validateSupportAttachment(file: {
  name: string;
  type: string;
  size: number;
}): { valid: boolean; error?: string; attachment?: SupportAttachment } {
  if (!ALLOWED_ATTACHMENT_TYPES.has(file.type)) {
    return {
      valid: false,
      error: `Unsupported file type (${file.type || "unknown"}). Allowed: PNG, JPEG, WEBP, PDF, TXT.`,
    };
  }
  if (file.size <= 0 || file.size > MAX_ATTACHMENT_BYTES) {
    return {
      valid: false,
      error: "Attachment must be between 1 byte and 5 MB.",
    };
  }
  return {
    valid: true,
    attachment: {
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: file.name.slice(0, 120),
      type: file.type,
      sizeBytes: file.size,
    },
  };
}

function storageKey(accountId: string): string {
  return `${STORAGE_KEY_PREFIX}:${accountId.trim() || "anonymous"}`;
}

export function mapBackendSupportItem(
  item: SupportMessageItem,
  accountId: string,
  pathway: NclexPathwayId
): SupportConversation {
  const messages: SupportChatMessage[] = [
    {
      id: `msg_${item.guidId}_req`,
      conversationId: item.guidId,
      sender: "learner",
      text: item.message,
      createdAt: item.createdAt,
      status: "sent",
      backendPersisted: true,
    },
  ];

  if (item.response) {
    messages.push({
      id: `msg_${item.guidId}_res`,
      conversationId: item.guidId,
      sender: "support",
      text: item.response,
      createdAt: item.respondedAt || item.updatedAt || item.createdAt,
      status: "sent",
      backendPersisted: true,
    });
  }

  return {
    id: item.guidId,
    accountId,
    pathway,
    title: item.title || item.category || "Support Conversation",
    status:
      item.status === "Resolved"
        ? "Resolved"
        : item.status === "Responded"
        ? "Responded"
        : "Open",
    unread: item.clientReadStatus === "Unread",
    messages,
    createdAt: item.createdAt,
    updatedAt: item.respondedAt || item.updatedAt || item.createdAt,
    source: "backend",
  };
}

export function loadSupportConversations(
  accountId: string,
  pathway: NclexPathwayId
): SupportConversation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(storageKey(accountId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (c): c is SupportConversation =>
          Boolean(c) &&
          typeof c === "object" &&
          c.accountId === (accountId.trim() || "anonymous") &&
          c.pathway === pathway
      )
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
  } catch {
    return [];
  }
}

export function saveSupportConversations(
  accountId: string,
  conversations: SupportConversation[]
): void {
  if (typeof window === "undefined") return;
  try {
    const scoped = conversations.filter(
      (c) => c.accountId === (accountId.trim() || "anonymous")
    );
    window.localStorage.setItem(storageKey(accountId), JSON.stringify(scoped.slice(0, 30)));
  } catch {
    // Ignore
  }
}

export async function sendSupportMessage(input: {
  accountId: string;
  email?: string;
  pathway: NclexPathwayId;
  conversationId?: string | null;
  text: string;
  attachments?: SupportAttachment[];
}): Promise<{
  ok: boolean;
  conversation: SupportConversation;
  message: SupportChatMessage;
  backendPersisted: boolean;
  error?: string;
}> {
  const clean = input.text.trim();
  const now = new Date().toISOString();
  const existing = loadSupportConversations(input.accountId, input.pathway);
  let target = existing.find((c) => c.id === input.conversationId) ?? null;

  if (!target) {
    target = {
      id: `sup_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      accountId: input.accountId,
      pathway: input.pathway,
      title: clean.length > 48 ? `${clean.slice(0, 45)}...` : clean || "Support Request",
      status: "Open",
      unread: false,
      messages: [],
      createdAt: now,
      updatedAt: now,
      source: "local-session",
    };
  }

  let backendPersisted = false;
  let errorMsg: string | undefined;
  let backendConversationId: string | undefined;

  // Attempt explicit backend submission when email is available
  if (input.email) {
    try {
      const res = await submitSupportIssue({
        userGuidId: input.accountId,
        email: input.email,
        phone: "",
        category: `${input.pathway} Support`,
        message: clean,
      });
      if (res && !res.error && res.success !== false) {
        backendPersisted = true;
        const returnedGuid =
          res.data &&
          typeof res.data === "object" &&
          "guidId" in res.data &&
          typeof (res.data as { guidId?: unknown }).guidId === "string"
            ? (res.data as { guidId: string }).guidId
            : undefined;
        if (returnedGuid) {
          backendConversationId = returnedGuid;
        }
      } else if (res?.error || res?.message) {
        errorMsg = res.error || res.message;
      }
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : undefined;
    }
  } else if (process.env.NODE_ENV === "production") {
    errorMsg = "Please sign in with an authorized learner account to send support messages.";
  }

  const resolvedConvId = backendConversationId || target.id;
  const isProd = process.env.NODE_ENV === "production";
  const msgStatus: SupportChatMessage["status"] =
    isProd && !backendPersisted ? "failed" : "sent";

  const msg: SupportChatMessage = {
    id: `smsg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    conversationId: resolvedConvId,
    sender: "learner",
    text: clean,
    attachments: input.attachments,
    createdAt: now,
    status: msgStatus,
    backendPersisted,
  };

  const updatedConv: SupportConversation = {
    ...target,
    id: resolvedConvId,
    messages: [...target.messages, msg],
    updatedAt: now,
    source: backendPersisted ? "backend" : "local-session",
  };

  const nextList = [updatedConv, ...existing.filter((c) => c.id !== updatedConv.id)];
  saveSupportConversations(input.accountId, nextList);

  return {
    ok: msgStatus === "sent",
    conversation: updatedConv,
    message: msg,
    backendPersisted,
    error:
      msgStatus === "failed"
        ? errorMsg || "Support backend is currently unreachable. Please retry."
        : undefined,
  };
}
