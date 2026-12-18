"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  History,
  Loader2,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { usePrepFordAi } from "./PrepFordAiContext";
import { MarkdownRenderer } from "./MarkdownRenderer";
import {
  appendMessageToConversation,
  clearAccountConversations,
  createEmptyConversation,
  loadAccountConversations,
  saveAccountConversations,
} from "@/lib/ai/conversationService";
import { executeApprovedAiAction } from "@/lib/ai/actionLayer";
import type { AiChatMessage, AiConversation, AiProposedAction } from "@/lib/ai/types";
import { getFrontendDataService } from "@/lib/frontend-data/service";
import { renderSystemSessionHeaders } from "@/lib/services/partial/helper/systemSessionHeaders";

const QUICK_PROMPTS = [
  "Explain my priority study areas right now",
  "Break down this nursing concept step by step",
  "Create a 5-day NCLEX study plan (propose action)",
  "Generate 3 high-yield flashcards on this topic",
];

export function PrepFordAiDrawer() {
  const router = useRouter();
  const {
    pathway,
    isOpen,
    closeAi,
    pageContext,
    pendingPrompt,
    clearPendingPrompt,
  } = usePrepFordAi();

  const [accountId, setAccountId] = useState<string>("dev-learner");
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [showHistory, setShowHistory] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const executedActionIdsRef = useRef<Set<string>>(new Set());
  const bottomRef = useRef<HTMLDivElement>(null);

  // Resolve active account ID for conversation isolation
  useEffect(() => {
    let active = true;
    const svc = getFrontendDataService();
    svc.getActiveUser().catch(() => null).then((u) => {
      if (!active) return;
      setIsAuthenticated(Boolean(u));
      const resolvedId = u?.id || u?.email || `local_${pathway}`;
      setAccountId(resolvedId);
      const loaded = loadAccountConversations(resolvedId, pathway);
      if (loaded.length > 0) {
        setConversations(loaded);
        setActiveId(loaded[0].id);
      } else {
        const fresh = createEmptyConversation(resolvedId, pathway);
        setConversations([fresh]);
        setActiveId(fresh.id);
      }
    });
    return () => {
      active = false;
    };
  }, [pathway]);

  const activeConversation =
    conversations.find((c) => c.id === activeId) ?? conversations[0] ?? null;

  useEffect(() => {
    if (isOpen && pendingPrompt) {
      setInput(pendingPrompt);
      clearPendingPrompt();
    }
  }, [isOpen, pendingPrompt, clearPendingPrompt]);

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [isOpen, activeConversation?.messages.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) closeAi();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeAi]);

  const updateConversation = (updated: AiConversation) => {
    setConversations((prev) => {
      const next = [updated, ...prev.filter((c) => c.id !== updated.id)];
      saveAccountConversations(accountId, pathway, next);
      return next;
    });
  };

  const handleNewConversation = () => {
    const fresh = createEmptyConversation(accountId, pathway);
    setConversations((prev) => {
      const next = [fresh, ...prev];
      saveAccountConversations(accountId, pathway, next);
      return next;
    });
    setActiveId(fresh.id);
    setShowHistory(false);
    setErrorMsg(null);
  };

  const handleClearConversations = () => {
    clearAccountConversations(accountId, pathway);
    const fresh = createEmptyConversation(accountId, pathway);
    setConversations([fresh]);
    setActiveId(fresh.id);
    setShowHistory(false);
    setErrorMsg(null);
  };

  const sendMessage = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || sending || !activeConversation) return;

    setErrorMsg(null);
    setLastFailedPrompt(null);
    if (!overrideText) setInput("");

    const lastMsg = activeConversation.messages[activeConversation.messages.length - 1];
    const isDuplicateRetry =
      Boolean(overrideText) &&
      lastMsg?.role === "user" &&
      lastMsg.content.trim() === text;

    const priorHistory = (
      isDuplicateRetry
        ? activeConversation.messages.slice(0, -1)
        : activeConversation.messages
    )
      .slice(-10)
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));

    const userMsg: AiChatMessage = {
      id: `msg_${Date.now()}_u`,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };

    const withUser = isDuplicateRetry
      ? activeConversation
      : appendMessageToConversation(activeConversation, userMsg);
    if (!isDuplicateRetry) {
      updateConversation(withUser);
    }
    setSending(true);

    try {
      const sessionHeaders = renderSystemSessionHeaders() as Record<string, string>;
      const res = await fetch("/api/ai-tutor/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...sessionHeaders,
        },
        body: JSON.stringify({
          message: text,
          pathway,
          history: priorHistory,
          pageContext,
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        success?: boolean;
        reply?: string;
        proposedAction?: AiProposedAction | null;
        error?: string;
      } | null;

      if (!res.ok || !data?.success || !data.reply) {
        throw new Error(data?.error || "PrepFord AI could not respond right now.");
      }

      const assistantMsg: AiChatMessage = {
        id: `msg_${Date.now()}_a`,
        role: "assistant",
        content: data.reply,
        createdAt: new Date().toISOString(),
        proposedAction: data.proposedAction ?? undefined,
      };
      updateConversation(appendMessageToConversation(withUser, assistantMsg));
    } catch (err) {
      setLastFailedPrompt(text);
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to reach PrepFord AI."
      );
    } finally {
      setSending(false);
    }
  };

  const handleActionDecision = async (
    messageId: string,
    action: AiProposedAction,
    approve: boolean
  ) => {
    if (!activeConversation) return;

    if (!approve) {
      const updatedMessages = activeConversation.messages.map((m) =>
        m.id === messageId && m.proposedAction
          ? {
              ...m,
              proposedAction: {
                ...m.proposedAction,
                status: "cancelled" as const,
                resultMessage: "Action cancelled by learner.",
              },
            }
          : m
      );
      updateConversation({ ...activeConversation, messages: updatedMessages });
      return;
    }

    const result = await executeApprovedAiAction({
      action,
      accountId,
      activePathway: pathway,
      authenticated: isAuthenticated,
      explicitlyApproved: true,
      executedActionIds: executedActionIdsRef.current,
      onNavigate: (path) => {
        router.push(path);
        closeAi();
      },
    });

    const updatedMessages = activeConversation.messages.map((m) =>
      m.id === messageId && m.proposedAction
        ? {
            ...m,
            proposedAction: {
              ...m.proposedAction,
              status: result.status,
              resultMessage: result.message,
            },
          }
        : m
    );
    updateConversation({ ...activeConversation, messages: updatedMessages });
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (!isOpen) return null;

  const isAssessmentLocked =
    pageContext?.pageType === "assessment" &&
    pageContext.assessment?.deliveryMode !== "tutor" &&
    !pageContext.assessment?.submitted;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="PrepFord AI Companion"
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#D6E9E3] bg-[#F1F6F4] text-[#193B42] shadow-2xl dark:border-slate-700 dark:bg-[#0B1220] dark:text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#D6E9E3] bg-[#193B42] px-4 py-3 text-white dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0A6265] text-[#F5EDE2]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold leading-tight">PrepFord AI</h2>
              <p className="text-[11px] text-[#D6E9E3]">
                {pathway === "NCLEX_RN" ? "NCLEX-RN" : "NCLEX-PN"} Companion
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              title="Conversation history"
              aria-label="Toggle conversation history"
              className="rounded-lg p-1.5 text-[#D6E9E3] hover:bg-white/10 cursor-pointer"
            >
              <History className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNewConversation}
              title="New conversation"
              aria-label="Start new conversation"
              className="rounded-lg p-1.5 text-[#D6E9E3] hover:bg-white/10 cursor-pointer"
            >
              <MessageSquarePlus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleClearConversations}
              title="Clear conversations"
              aria-label="Clear conversations"
              className="rounded-lg p-1.5 text-[#D6E9E3] hover:bg-white/10 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={closeAi}
              aria-label="Close PrepFord AI"
              className="rounded-lg p-1.5 text-[#D6E9E3] hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Context & Persistence Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D6E9E3] bg-[#D6E9E3]/40 px-4 py-2 text-[11px] dark:border-slate-800 dark:bg-slate-900/60">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#0A6265] dark:text-teal-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Context: {pageContext?.pageType ? pageContext.pageType.replace("-", " ") : "workspace"}
            {isAssessmentLocked ? " (Answer-Key Protected)" : ""}
          </span>
          <span className="text-[10px] text-slate-600 dark:text-slate-400">
            Saved locally per account
          </span>
        </div>

        {/* History Drawer */}
        {showHistory && (
          <div className="max-h-52 overflow-y-auto border-b border-[#D6E9E3] bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Recent Conversations
            </p>
            <div className="space-y-1">
              {conversations.map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => {
                    setActiveId(conv.id);
                    setShowHistory(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition cursor-pointer ${
                    conv.id === activeConversation?.id
                      ? "bg-[#D6E9E3] font-bold text-[#193B42] dark:bg-teal-900/50 dark:text-white"
                      : "hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <span className="truncate">{conv.title}</span>
                  <span className="ml-2 shrink-0 text-[10px] opacity-60">
                    {conv.messages.length}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages Area */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {activeConversation && activeConversation.messages.length === 0 ? (
            <div className="space-y-4 rounded-2xl border border-[#D6E9E3] bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0A6265] text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">
                    Welcome to PrepFord AI ({pathway === "NCLEX_RN" ? "RN" : "PN"})
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    Ask clinical questions, review performance insights, or propose a study plan or flashcard set. Changes to your saved data always require your approval.
                  </p>
                </div>
              </div>
              <div className="grid gap-2">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="rounded-xl border border-[#D6E9E3] bg-[#F1F6F4] px-3 py-2 text-left text-xs font-medium text-[#193B42] transition hover:border-[#0A6265] hover:bg-[#D6E9E3]/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            activeConversation?.messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 shadow-xs ${
                    msg.role === "user"
                      ? "bg-[#0A6265] text-white"
                      : "border border-[#D6E9E3] bg-white text-[#193B42] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  }`}
                >
                  {msg.role === "user" ? (
                    <p className="whitespace-pre-wrap text-[13px]">{msg.content}</p>
                  ) : (
                    <div>
                      <MarkdownRenderer
                        content={msg.content}
                        pathway={pathway}
                        authenticated={isAuthenticated}
                        onNavigate={closeAi}
                      />
                      <div className="mt-2 flex items-center justify-end gap-2 border-t border-slate-100 pt-1.5 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-[#0A6265] dark:text-slate-400 cursor-pointer"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3 w-3" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" /> Copy
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Proposed Action Approval Card */}
                {msg.proposedAction && (
                  <div className="mt-2 w-full max-w-[92%] rounded-xl border border-[#C58B43]/50 bg-[#F5EDE2] p-3 text-xs text-[#193B42] dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-100">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{msg.proposedAction.title}</span>
                      <span className="rounded-full bg-[#C58B43]/20 px-2 py-0.5 text-[10px] font-bold uppercase">
                        {msg.proposedAction.status}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] opacity-90">{msg.proposedAction.summary}</p>

                    {msg.proposedAction.status === "pending" ? (
                      <div className="mt-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleActionDecision(msg.id, msg.proposedAction!, true)
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0A6265] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#193B42] cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve & Apply
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleActionDecision(msg.id, msg.proposedAction!, false)
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      </div>
                    ) : (
                      msg.proposedAction.resultMessage && (
                        <p className="mt-2 text-[11px] font-semibold">
                          {msg.proposedAction.resultMessage}
                        </p>
                      )
                    )}
                  </div>
                )}
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-[#0A6265] dark:text-teal-300">
              <Loader2 className="h-4 w-4 animate-spin" />
              PrepFord AI is thinking...
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start justify-between gap-2 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              {lastFailedPrompt && (
                <button
                  type="button"
                  onClick={() => sendMessage(lastFailedPrompt)}
                  disabled={sending}
                  className="shrink-0 rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-bold text-rose-800 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-700 dark:bg-rose-900/50 dark:text-rose-100 cursor-pointer"
                >
                  Retry
                </button>
              )}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="border-t border-[#D6E9E3] bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-end gap-2">
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder={`Ask PrepFord AI (${pathway === "NCLEX_RN" ? "RN" : "PN"})...`}
              aria-label="Message PrepFord AI"
              className="flex-1 resize-none rounded-xl border border-[#D6E9E3] bg-[#F1F6F4] px-3 py-2 text-xs text-[#193B42] focus:border-[#0A6265] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message to PrepFord AI"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0A6265] text-white transition hover:bg-[#193B42] disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
