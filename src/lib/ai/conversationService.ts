import type { NclexPathwayId } from "@/lib/frontend-data/types";
import type { AiChatMessage, AiConversation } from "./types";

const STORAGE_PREFIX = "prepford_ai_conversations_v1";

function getStorageKey(accountId: string, pathway: NclexPathwayId): string {
  const safeAccount = accountId.trim() || "anonymous";
  return `${STORAGE_PREFIX}:${safeAccount}:${pathway}`;
}

export function deriveConversationTitle(firstUserMessage: string): string {
  const clean = firstUserMessage.replace(/\s+/g, " ").trim();
  if (!clean) return "New NCLEX Study Session";
  return clean.length > 52 ? `${clean.slice(0, 49)}...` : clean;
}

export function createEmptyConversation(
  accountId: string,
  pathway: NclexPathwayId
): AiConversation {
  const now = new Date().toISOString();
  return {
    id: `conv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    accountId: accountId.trim() || "anonymous",
    pathway,
    title: "New NCLEX Study Session",
    messages: [],
    createdAt: now,
    updatedAt: now,
    persistenceMode: "local-session",
  };
}

export function loadAccountConversations(
  accountId: string,
  pathway: NclexPathwayId
): AiConversation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(getStorageKey(accountId, pathway));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (c): c is AiConversation =>
        Boolean(c) &&
        typeof c === "object" &&
        c.accountId === (accountId.trim() || "anonymous") &&
        c.pathway === pathway &&
        Array.isArray(c.messages)
    );
  } catch {
    return [];
  }
}

export function saveAccountConversations(
  accountId: string,
  pathway: NclexPathwayId,
  conversations: AiConversation[]
): void {
  if (typeof window === "undefined") return;
  try {
    const scoped = conversations
      .filter((c) => c.accountId === (accountId.trim() || "anonymous") && c.pathway === pathway)
      .slice(0, 25);
    window.localStorage.setItem(getStorageKey(accountId, pathway), JSON.stringify(scoped));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function appendMessageToConversation(
  conversation: AiConversation,
  message: AiChatMessage
): AiConversation {
  const isFirstUserMsg =
    message.role === "user" && !conversation.messages.some((m) => m.role === "user");
  const title = isFirstUserMsg
    ? deriveConversationTitle(message.content)
    : conversation.title;

  return {
    ...conversation,
    title,
    messages: [...conversation.messages, message],
    updatedAt: message.createdAt,
  };
}

export function clearAccountConversations(
  accountId: string,
  pathway: NclexPathwayId
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(getStorageKey(accountId, pathway));
  } catch {
    // Ignore
  }
}
